/* ==========================================================================
   state.js
   The two shared "notebooks" every other file uses:
     - state : what the app currently knows (ideas, which tab is open, ...)
     - els   : quick references to the page elements defined in index.html
   Nothing here does any work. It only holds things.
   ========================================================================== */

const state = {
  ideas: [],               // every idea, newest first

  currentTab: "new",       // "new" | "all" | "done"
  listView: "list",        // "list" | "tags"   (only used on the All Ideas tab)
  searchText: "",          // what is typed in the search box
  starredOnly: false,      // is the "★ Starred" filter on?

  editingId: null,         // id of the idea being edited, or null when adding a new one
  editingFromTab: null,    // the tab to return to once the edit is finished

  openIdeaIds: new Set(),  // ideas whose cards are currently expanded
  openTagGroups: new Set(),// tag groups that are currently expanded (By tag view)

  undoAction: null,        // what the Undo button does right now (or null)
  toastTimer: null,        // timer that hides the pop-up message
};

// Used as the group name for ideas that have no tags in the "By tag" view.
const NO_TAG_GROUP = "(no tag)";

// The ids here must match the ids in index.html.
const els = {
  tabButtons: {
    new: document.getElementById("tabNew"),
    all: document.getElementById("tabAll"),
    done: document.getElementById("tabDone"),
  },

  ideaForm: document.getElementById("ideaForm"),
  titleInput: document.getElementById("titleInput"),
  detailsInput: document.getElementById("detailsInput"),
  tagsInput: document.getElementById("tagsInput"),
  tagSuggestions: document.getElementById("tagSuggestions"),
  linkInput: document.getElementById("linkInput"),
  statusText: document.getElementById("statusText"),
  cancelEditButton: document.getElementById("cancelEditButton"),
  saveButton: document.getElementById("saveButton"),

  searchInput: document.getElementById("searchInput"),
  viewSwitch: document.getElementById("viewSwitch"),
  listViewButton: document.getElementById("listViewButton"),
  tagViewButton: document.getElementById("tagViewButton"),
  starredButton: document.getElementById("starredButton"),

  ideaList: document.getElementById("ideaList"),
  copyButton: document.getElementById("copyButton"),
  backupMessage: document.getElementById("backupMessage"),

  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toastMessage"),
  undoButton: document.getElementById("undoButton"),
};
