/* ==========================================================================
   app.js
   The starting point. Connects every button and box on the page to the
   functions in actions.js, then loads the saved ideas and draws the screen.
   This file loads last, so everything it uses already exists.
   ========================================================================== */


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
state.ideas = loadIdeas();
render();
