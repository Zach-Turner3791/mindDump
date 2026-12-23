/* ==========================================================================
   app.js
   The starting point. Connects every button and box on the page to the
   functions in actions.js and cloud.js, then loads the ideas and draws the
   screen. This file loads last, so everything it uses already exists.
   ========================================================================== */


/* ---- Sign-in screen (cloud mode) --------------------------------------- */
els.googleSignInButton.onclick = signInWithGoogle;
els.emailSignInButton.onclick = signInWithEmail;
els.emailSignUpButton.onclick = createEmailAccount;
els.resetPasswordButton.onclick = sendPasswordReset;
els.signOutButton.onclick = signOut;

// Pressing Enter in the password box signs in.
els.passwordInput.onkeydown = event => {
  if (event.key === "Enter") signInWithEmail();
};


/* ---- Main tabs ---------------------------------------------------------- */
for (const tabName in els.tabButtons) {
  els.tabButtons[tabName].onclick = () => {
    state.currentTab = tabName;
    render();
    window.scrollTo(0, 0);
  };
}


/* ---- Add / edit form ---------------------------------------------------- */
els.saveButton.onclick = saveIdeaFromForm;
els.cancelEditButton.onclick = cancelEditing;
els.tagsInput.oninput = renderTagSuggestions;   // keep the highlighted suggestions in sync


/* ---- All Ideas tab controls -------------------------------------------- */
els.searchInput.oninput = () => {
  state.searchText = els.searchInput.value;
  render();
};

els.listViewButton.onclick = () => {
  state.listView = "list";
  render();
};

els.tagViewButton.onclick = () => {
  state.listView = "tags";
  render();
};

els.starredButton.onclick = () => {
  state.starredOnly = !state.starredOnly;
  render();
};


/* ---- Bottom of the page ------------------------------------------------- */
els.copyButton.onclick = copyAllIdeas;
els.undoButton.onclick = runUndo;


/* ---- Start -------------------------------------------------------------- */
if (cloudIsConfigured()) {
  // Cloud mode: ideas come from Firebase once someone signs in.
  state.mode = "cloud";
  render();            // shows "Loading…" until Firebase reports who is signed in
  startCloud();        // calls render() again as soon as it knows
} else {
  // Local-only mode: ideas stay in this browser.
  state.mode = "local";
  state.ideas = loadLocalIdeas();
  render();
}
