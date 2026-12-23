/* ==========================================================================
   storage.js
   Saving ideas. The app has two modes:
     - "local": ideas are saved in this browser only (localStorage)
     - "cloud": ideas are saved in your Firebase account (see cloud.js)

   The rest of the app doesn't care which mode is on. It just calls
   persistIdea() and persistRemoval() from here.

   An idea looks like this:
     {
       id:          1766313720000,        unique number (the time it was created)
       title:       "Backyard fire pit",
       text:        "Use the leftover pavers...",
       link:        "https://youtube.com/...",   or "" when there is none
       tags:        ["backyard", "diy"],
       createdAt:   1766313720000,        when it was created
       starred:     false,
       done:        false,                true once marked complete
       completedAt: 0                     when it was completed (0 = not completed)
     }
   ========================================================================== */

const STORAGE_KEY = "minddump";


/* ---- Saving, in either mode --------------------------------------------- */

// Call after adding or changing an idea.
function persistIdea(idea) {
  if (state.mode === "cloud") {
    cloudSaveIdea(idea);
  } else {
    saveLocalIdeas(state.ideas);
  }
}

// Call after deleting an idea (the idea is already removed from state.ideas).
function persistRemoval(idea) {
  if (state.mode === "cloud") {
    cloudDeleteIdea(idea);
  } else {
    saveLocalIdeas(state.ideas);
  }
}


/* ---- Local mode (this browser only) ------------------------------------- */

// Reads every locally saved idea. Never throws: a missing or corrupted save gives [].
function loadLocalIdeas() {
  let savedIdeas = [];
  try {
    savedIdeas = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (error) {
    savedIdeas = [];
  }
  return savedIdeas.map(upgradeSavedIdea);
}

// Writes every idea to this browser. Shows a message if the browser refuses
// (for example when storage is full or disabled).
function saveLocalIdeas(ideas) {
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
  } catch (error) {
    saved = false;
  }
  els.backupMessage.textContent = saved ? "" : "Couldn’t save on this device.";
}

// Small wrappers so a browser with storage turned off can't crash the app.
function readLocalFlag(key) {
  try { return localStorage.getItem(key); } catch (error) { return null; }
}
function writeLocalFlag(key, value) {
  try { localStorage.setItem(key, value); } catch (error) { /* ignore */ }
}


/* ---- Upgrading old data ------------------------------------------------- */

// Makes sure an idea has every field, so ideas saved by older versions of the
// app keep working. Older versions used the names ts, star and doneTs, and
// older ones had no title, tags or completed fields at all.
function upgradeSavedIdea(saved, position) {
  const title = saved.title || "";
  const text = saved.text || "";

  // Very old ideas kept #tags inside their text; pull those out into real tags.
  const tagsFoundInText = parseTags((title + " " + text).match(/#[\w-]+/g)?.join(" "));

  return {
    id: saved.id || Date.now() + position,
    title: title,
    text: text,
    link: saved.link || "",
    tags: Array.isArray(saved.tags) ? saved.tags : tagsFoundInText,
    createdAt: saved.createdAt ?? saved.ts ?? Date.now(),
    starred: Boolean(saved.starred ?? saved.star),
    done: Boolean(saved.done),
    completedAt: saved.completedAt ?? saved.doneTs ?? 0,
  };
}
