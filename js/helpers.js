/* ==========================================================================
   helpers.js
   Small, general-purpose functions. None of these touch the page or the
   saved data, so they are easy to understand and safe to reuse.
   ========================================================================== */


/* ---- Tags ---------------------------------------------------------------- */

// Tags must look like "#road_trip": a # followed by letters, numbers or underscores.
const VALID_TAG_PATTERN = /^#[\p{L}\p{N}_]+$/u;

// Turns the text from the tags box into a clean list.
//   "#Road_Trip, #gift_ideas #road_trip"  ->  ["road_trip", "gift_ideas"]
// (drops the #, lowercases, removes blanks and duplicates)
function parseTags(tagsText) {
  const words = (tagsText || "").split(/[,\s]+/);
  const cleaned = words
    .map(word => word.replace(/^#+/, "").trim().toLowerCase())
    .filter(word => word !== "");
  return [...new Set(cleaned)];
}

// Returns the words in the tags box that are NOT in the "#like_this" format.
// An empty list means everything is fine.
function findInvalidTags(tagsText) {
  const words = tagsText.match(/[^\s,]+/g) || [];
  return words.filter(word => !VALID_TAG_PATTERN.test(word));
}

// ["road_trip", "gift"]  ->  "#road_trip #gift"   (for filling the tags box)
function tagsToText(tags) {
  return tags.map(tag => "#" + tag).join(" ");
}


/* ---- Links --------------------------------------------------------------- */

// Cleans up a pasted link. Adds "https://" if it is missing.
// Returns "" if the text is empty or isn't a real web address.
function normalizeLink(rawLink) {
  let link = (rawLink || "").trim();
  if (link === "") return "";

  if (!/^https?:\/\//i.test(link)) {
    link = "https://" + link;
  }

  try {
    const url = new URL(link);
    const isWebLink = url.protocol === "http:" || url.protocol === "https:";
    return isWebLink ? url.href : "";
  } catch (error) {
    return "";
  }
}

// "https://www.youtube.com/watch?v=abc"  ->  "youtube.com"
function hostName(link) {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch (error) {
    return link;
  }
}


/* ---- Dates --------------------------------------------------------------- */

// "Dec 21"
function formatShortDate(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// "Dec 21, 2026 · 10:42 AM"
function formatFullDateTime(timestamp) {
  const date = new Date(timestamp);
  const day = date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return day + " · " + time;
}


/* ---- Ideas --------------------------------------------------------------- */

// The title to show in the list. If she left the title blank, use the first
// line of the details instead.
function displayTitle(idea) {
  if (idea.title) return idea.title;
  const firstLine = idea.text.split("\n")[0].slice(0, 80);
  return firstLine || "Untitled";
}


/* ---- Building page elements --------------------------------------------- */

// Shortcut for creating an element:  createEl("div", "idea-card", "Hello")
// Using textContent (not innerHTML) means typed text can never be treated as code.
function createEl(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
