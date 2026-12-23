# Turning on sign-in and sync (Firebase)

Until you do this, the app works in **local-only mode**: no sign-in, and ideas stay on one device.
Once `js/firebase-config.js` is filled in, the app asks people to sign in and syncs their ideas between devices.

This takes about 15 minutes and is free for personal use.

---

## 1. Create a Firebase project
1. Go to **https://console.firebase.google.com** and sign in with a Google account.
2. Click **Create a project** (or **Add project**), name it `mind-dump`, and continue.
3. When it asks about Google Analytics, turn it **off** (you don't need it), then click **Create project**.

## 2. Register the web app and copy its settings
1. On the project's home page, click the **web icon `</>`** ("Add app").
2. Nickname: `Mind Dump`. Leave "Firebase Hosting" **unchecked**. Click **Register app**.
3. You'll see a block of code containing `firebaseConfig = { ... }`. Copy these four values into
   **`js/firebase-config.js`**, replacing the `PASTE_...` text (keep the quotes):
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `appId`

These values are not secrets. It's normal for them to be in a public GitHub repo.

## 3. Turn on the sign-in methods
1. In the left menu: **Build > Authentication > Get started**.
2. Open the **Sign-in method** tab.
3. Click **Google**, switch it **Enable**, pick your email as the support email, **Save**.
4. Click **Email/Password**, switch the first toggle **Enable** (leave "Email link" off), **Save**.

## 4. Allow your website address
Google only lets sign-in happen from addresses you approve.
1. In **Authentication**, open the **Settings** tab, then **Authorized domains**.
2. Click **Add domain** and enter `YOUR-GITHUB-USERNAME.github.io` (just the host, no `https://` and no path).
3. `localhost` is already allowed. If you test with VS Code's Live Server, open
   `http://localhost:5500` (not `127.0.0.1`), or add `127.0.0.1` to this list too.

## 5. Create the database and lock it down
1. In the left menu: **Build > Firestore Database > Create database**.
2. Pick a location near you (this can't be changed later), and choose **Start in production mode**. Click **Create**.
3. Open the **Rules** tab, delete what's there, paste in the contents of **`firestore.rules`** from this project, and click **Publish**.
   These rules mean each person can read and write only their own ideas.

## 6. Publish the updated app
In VS Code: **Source Control**, type a message like `Add sign-in`, **Commit**, then **Sync Changes**.
Wait about a minute for GitHub Pages to update, then open your link.

## 7. Test it
1. Open your link on a computer. You should see **Continue with Google** and an email form.
2. Sign in, add an idea, and check that it shows up.
3. Open the link in another browser (or on your phone), sign in with the same account, and check the idea is there.
4. Delete the idea in one place and watch it disappear in the other.

---

## On the iPhone
- Open the link in Safari and **Add to Home Screen** as before, then sign in from the Home Screen icon.
- **Google sign-in inside a Home Screen app on iPhone can be unreliable.** The app tries a pop-up first and
  falls back to a full-page redirect, but iOS sometimes interferes. If "Continue with Google" doesn't work
  there, use **Create account** with an email and password. It works everywhere. If she wants to keep
  using Google, sign in with Google once in Safari and use the email option from the Home Screen.
- Ideas saved on a phone **before** sign-in was turned on are copied into the account automatically the first time
  anyone signs in on that phone. The copy on the phone is left as it was.

## Good to know
- **Cost:** Firebase's free plan is far more than a personal notebook will use.
- **Privacy:** ideas are stored in your Firebase project, tied to each person's account. As the project owner you
  can see the data in the Firebase console. Don't share sign-ins you want to keep private.
- **Keep the web address the same.** Sign-in only works from addresses listed in step 4. If you ever change the
  link (new repo name, custom domain), add the new address there.
- **Offline:** the app can keep working without a connection and syncs when it's back, but it needs to be loaded
  at least once with a connection.
- **Backups:** "Copy all ideas" still works as a manual backup.
