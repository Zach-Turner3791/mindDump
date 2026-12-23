/* ==========================================================================
   cloud.js
   Everything about Firebase: signing in and out, and keeping ideas in the
   cloud database so they sync between devices.

   Where the data lives in Firestore:
     users / {your user id} / ideas / {idea id}     (one document per idea)

   If js/firebase-config.js has not been filled in, none of this runs and the
   app stays in local-only mode.

   Order of this file:
     1. Setup
     2. Signing in and out
     3. Syncing ideas
     4. Uploading ideas that were saved on this device before signing in
     5. Friendly error messages
   ========================================================================== */

let firebaseAuth = null;
let firestoreDb = null;

// Remembers that this device's old local ideas were already uploaded once,
// so they are never copied into a second account on a shared device.
const IMPORTED_FLAG_KEY = "minddump_imported_to_cloud";


/* ---- 1. Setup ----------------------------------------------------------- */

// True once real values have been pasted into js/firebase-config.js.
function cloudIsConfigured() {
  return typeof firebaseConfig !== "undefined"
    && Boolean(firebaseConfig.apiKey)
    && !String(firebaseConfig.apiKey).startsWith("PASTE");
}

// Connects to Firebase and starts watching who is signed in.
function startCloud() {
  if (typeof firebase === "undefined") {
    // The Firebase scripts didn't load (for example no internet).
    state.sdkMissing = true;
    state.authReady = true;
    showAuthMessage("Couldn’t reach the sign-in service. Check your connection and reload.");
    render();
    return;
  }

  firebase.initializeApp(firebaseConfig);
  firebaseAuth = firebase.auth();
  firestoreDb = firebase.firestore();

  // Lets the app keep working offline and catch up later.
  firestoreDb.enablePersistence({ synchronizeTabs: true }).catch(() => { /* not supported here: fine */ });

  // If we came back from a Google sign-in redirect, report any error from it.
  firebaseAuth.getRedirectResult().catch(showAuthError);

  firebaseAuth.onAuthStateChanged(handleAuthChange);
}

// Runs whenever someone signs in or out (and once at startup).
function handleAuthChange(user) {
  stopCloudSync();
  state.user = user;
  state.authReady = true;

  if (user) {
    startCloudSync(user);
  } else {
    clearAppData();
  }
  render();
}

// Forgets everything on screen, so the next person who signs in starts clean.
function clearAppData() {
  state.ideas = [];
  state.currentTab = "new";
  state.listView = "list";
  state.searchText = "";
  state.starredOnly = false;
  state.openIdeaIds.clear();
  state.openTagGroups.clear();
  state.importChecked = false;
  els.searchInput.value = "";
  els.emailInput.value = "";
  els.passwordInput.value = "";
  clearForm();
  hideToast();
}


/* ---- 2. Signing in and out ---------------------------------------------- */

function signInWithGoogle() {
  if (!firebaseAuth) return;
  showAuthMessage("");

  const provider = new firebase.auth.GoogleAuthProvider();
  firebaseAuth.signInWithPopup(provider).catch(error => {
    // Some phones don't allow pop-ups (especially Home Screen apps). Use a full-page redirect instead.
    const popupNotAllowed = ["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"];
    if (popupNotAllowed.includes(error.code)) {
      firebaseAuth.signInWithRedirect(provider).catch(showAuthError);
    } else {
      showAuthError(error);
    }
  });
}

function signInWithEmail() {
  const { email, password } = readEmailForm();
  if (!email || !password) return showAuthMessage("Enter your email and password.");
  firebaseAuth.signInWithEmailAndPassword(email, password).catch(showAuthError);
}

function createEmailAccount() {
  const { email, password } = readEmailForm();
  if (!email || !password) return showAuthMessage("Enter an email and a password (6+ characters).");
  firebaseAuth.createUserWithEmailAndPassword(email, password).catch(showAuthError);
}

function sendPasswordReset() {
  const { email } = readEmailForm();
  if (!email) return showAuthMessage("Type your email above first, then tap “Forgot password?”.");
  firebaseAuth.sendPasswordResetEmail(email)
    .then(() => showAuthMessage("If that email has an account, a reset link is on its way."))
    .catch(showAuthError);
}

function signOut() {
  if (firebaseAuth) firebaseAuth.signOut();
}

function readEmailForm() {
  return { email: els.emailInput.value.trim(), password: els.passwordInput.value };
}

function showAuthMessage(message) {
  els.authMessage.textContent = message;
}


/* ---- 3. Syncing ideas --------------------------------------------------- */

// The list of this person's ideas in Firestore.
function ideasCollection(userId) {
  return firestoreDb.collection("users").doc(userId).collection("ideas");
}

function ideaDocument(userId, ideaId) {
  return ideasCollection(userId).doc(String(ideaId));
}

// Starts listening. The callback runs once now and again every time ANY device
// changes an idea, so the screen always matches the cloud.
function startCloudSync(user) {
  state.unsubscribeSync = ideasCollection(user.uid).onSnapshot(
    snapshot => {
      state.ideas = snapshot.docs
        .map(doc => upgradeSavedIdea(doc.data(), 0))
        .sort((a, b) => b.createdAt - a.createdAt);   // newest first

      // Wait for real server data before checking for on-device ideas to upload.
      if (!snapshot.metadata.fromCache) uploadLocalIdeasOnce(user.uid);

      render();
    },
    error => {
      els.backupMessage.textContent = "Sync problem: " + error.message;
    }
  );
}

function stopCloudSync() {
  if (state.unsubscribeSync) state.unsubscribeSync();
  state.unsubscribeSync = null;
}

// Called by storage.js when an idea is added or changed.
function cloudSaveIdea(idea) {
  if (!state.user) return;
  ideaDocument(state.user.uid, idea.id).set({ ...idea }).catch(showSaveError);
}

// Called by storage.js when an idea is deleted.
function cloudDeleteIdea(idea) {
  if (!state.user) return;
  ideaDocument(state.user.uid, idea.id).delete().catch(showSaveError);
}

function showSaveError(error) {
  els.backupMessage.textContent = "Couldn’t save: " + error.message;
}


/* ---- 4. Uploading ideas saved on this device before signing in ---------- */

// The first time anyone signs in on this device, copy the ideas that were
// saved here (in local-only mode) into their account. Runs only once per device.
// The on-device copies are left untouched as a backup.
function uploadLocalIdeasOnce(userId) {
  if (state.importChecked) return;
  state.importChecked = true;
  if (readLocalFlag(IMPORTED_FLAG_KEY)) return;

  const idsAlreadyInCloud = new Set(state.ideas.map(idea => String(idea.id)));
  const ideasToUpload = loadLocalIdeas().filter(idea => !idsAlreadyInCloud.has(String(idea.id)));

  if (ideasToUpload.length === 0) {
    writeLocalFlag(IMPORTED_FLAG_KEY, "1");
    return;
  }

  // Firestore accepts at most 500 writes at once, so send in chunks.
  const uploads = [];
  for (let start = 0; start < ideasToUpload.length; start += 400) {
    const batch = firestoreDb.batch();
    ideasToUpload.slice(start, start + 400).forEach(idea => {
      batch.set(ideaDocument(userId, idea.id), { ...idea });
    });
    uploads.push(batch.commit());
  }

  Promise.all(uploads)
    .then(() => {
      writeLocalFlag(IMPORTED_FLAG_KEY, "1");
      const count = ideasToUpload.length;
      showToast("Added " + count + " idea" + (count > 1 ? "s" : "") + " from this device to your account");
    })
    .catch(showSaveError);
}


/* ---- 5. Friendly error messages ----------------------------------------- */

function showAuthError(error) {
  // Closing the Google window isn't an error worth showing.
  const quietErrors = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];
  if (quietErrors.includes(error.code)) return;
  showAuthMessage(friendlyAuthMessage(error));
}

function friendlyAuthMessage(error) {
  const messages = {
    "auth/invalid-email": "That email address doesn’t look right.",
    "auth/missing-password": "Enter your password.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/user-not-found": "Email or password is incorrect.",
    "auth/email-already-in-use": "There’s already an account with that email. Try signing in.",
    "auth/weak-password": "Pick a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/network-request-failed": "Can’t reach the sign-in service. Check your connection.",
    "auth/unauthorized-domain": "This web address isn’t allowed to sign in yet. See FIREBASE_SETUP.md (Authorized domains).",
    "auth/operation-not-allowed": "This sign-in method isn’t turned on in Firebase yet. See FIREBASE_SETUP.md.",
  };
  return messages[error.code] || "Couldn’t sign in (" + (error.code || error.message) + ").";
}
