/* ==========================================================================
   storage.js
   Saving ideas to, and loading them from, the browser's localStorage.
   The data stays on this device only.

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


// Reads every saved idea. Never throws: a missing or corrupted save gives [].
function loadIdeas() {
  let savedIdeas = [];
  try {
    savedIdeas = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (error) {
    savedIdeas = [];
  }
  return savedIdeas.map(upgradeSavedIdea);
}


// Writes every idea. Returns true if it worked, false if the browser refused
// (for example when storage is full or disabled).
function saveIdeas(ideas) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
    return true;
  } catch (error) {
    return false;
  }
}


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
