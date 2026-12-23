/* ==========================================================================
   actions.js
   Everything the user can DO: save, edit, complete, star, delete, undo, copy.
   Each function changes the data (state.ideas), then calls
   saveAndRender(idea) so the change is stored (see storage.js) and the
   screen updates.
   (render() lives in render.js)
   ========================================================================== */


/* ---- Shared ------------------------------------------------------------- */

// Store the idea that just changed (see storage.js), then redraw the screen.
function saveAndRender(changedIdea) {
  if (changedIdea) persistIdea(changedIdea);
  render();
}

// Finds an idea by id. Used when undoing, because the idea object may have been
// replaced by a fresh copy from the cloud in the meantime.
function findIdea(ideaId) {
  return state.ideas.find(idea => idea.id === ideaId);
}

// Shows the small pop-up message at the bottom of the screen for 6 seconds.
// Pass an undoAction function to also show an Undo button.
function showToast(message, undoAction) {
  els.toastMessage.textContent = message;
  els.undoButton.hidden = !undoAction;
  els.toast.style.display = "flex";
  state.undoAction = undoAction || null;

  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(hideToast, 6000);
}

function hideToast() {
  els.toast.style.display = "none";
  state.undoAction = null;
}

function runUndo() {
  const undo = state.undoAction;
  hideToast();
  if (undo) undo();
}


/* ---- The add / edit form ------------------------------------------------ */

function clearForm() {
  state.editingId = null;
  state.editingFromTab = null;

  els.titleInput.value = "";
  els.detailsInput.value = "";
  els.tagsInput.value = "";
  els.linkInput.value = "";

  els.cancelEditButton.hidden = true;
  els.saveButton.textContent = "Save idea";
}

// Fills the form with an existing idea and switches to the New Ideas tab.
function startEditing(idea) {
  state.editingId = idea.id;
  state.editingFromTab = state.currentTab;   // remember where to go back to
  state.currentTab = "new";

  els.titleInput.value = idea.title;
  els.detailsInput.value = idea.text;
  els.tagsInput.value = tagsToText(idea.tags);
  els.linkInput.value = idea.link;

  els.cancelEditButton.hidden = false;
  els.saveButton.textContent = "Update idea";

  render();
  window.scrollTo(0, 0);
  els.titleInput.focus();
}

function cancelEditing() {
  const returnToTab = state.editingFromTab;
  clearForm();
  if (returnToTab) state.currentTab = returnToTab;
  render();
}

// Runs when "Save idea" / "Update idea" is pressed.
function saveIdeaFromForm() {
  const title = els.titleInput.value.trim();
  const text = els.detailsInput.value.trim();
  const rawLink = els.linkInput.value.trim();
  const rawTags = els.tagsInput.value;

  // Ignore a completely empty form.
  if (!title && !text && !rawLink) return;

  // Check the link and the tags before saving anything.
  const link = normalizeLink(rawLink);
  if (rawLink && !link) {
    els.statusText.textContent = "That link doesn’t look right.";
    return;
  }

  if (findInvalidTags(rawTags).length > 0) {
    els.statusText.textContent = "Tags need a # and underscores, like #road_trip";
    els.tagsInput.focus();
    return;
  }
  const tags = parseTags(rawTags);

  const isEditing = state.editingId !== null;
  const returnToTab = state.editingFromTab;
  let changedIdea = null;

  if (isEditing) {
    // Update the existing idea in place (keeps its date, star and status).
    const idea = findIdea(state.editingId);
    if (idea) {
      idea.title = title;
      idea.text = text;
      idea.link = link;
      idea.tags = tags;
      changedIdea = idea;
    }
  } else {
    // Create a brand new idea at the top of the list.
    changedIdea = {
      id: Date.now(),
      title: title,
      text: text,
      link: link,
      tags: tags,
      createdAt: Date.now(),
      starred: false,
      done: false,
      completedAt: 0,
    };
    state.ideas.unshift(changedIdea);
  }

  clearForm();
  if (returnToTab) state.currentTab = returnToTab;
  saveAndRender(changedIdea);
  showToast(isEditing ? "Idea updated" : "Idea saved");
}


/* ---- Buttons on each idea ----------------------------------------------- */

function toggleStar(idea) {
  idea.starred = !idea.starred;
  saveAndRender(idea);
}

// Moves an idea to Completed, or back to New Ideas if it is already completed.
function toggleComplete(idea) {
  if (idea.done) {
    const previousCompletedAt = idea.completedAt;
    idea.done = false;
    idea.completedAt = 0;
    saveAndRender(idea);
    showToast("Moved back to New Ideas", () => {
      const current = findIdea(idea.id) || idea;
      current.done = true;
      current.completedAt = previousCompletedAt;
      saveAndRender(current);
    });
  } else {
    idea.done = true;
    idea.completedAt = Date.now();
    state.openIdeaIds.delete(idea.id);   // collapse it as it moves away
    saveAndRender(idea);
    showToast("Moved to Completed", () => {
      const current = findIdea(idea.id) || idea;
      current.done = false;
      current.completedAt = 0;
      saveAndRender(current);
    });
  }
}

function deleteIdea(idea) {
  const originalPosition = state.ideas.indexOf(idea);
  state.ideas = state.ideas.filter(item => item !== idea);

  // If this idea was being edited, close the form.
  if (state.editingId === idea.id) clearForm();

  persistRemoval(idea);
  render();

  showToast("Idea deleted", () => {
    state.ideas.splice(originalPosition, 0, idea);   // put it back where it was
    saveAndRender(idea);
  });
}

// Open or close one idea's card.
function toggleIdeaOpen(idea) {
  if (state.openIdeaIds.has(idea.id)) {
    state.openIdeaIds.delete(idea.id);
  } else {
    state.openIdeaIds.add(idea.id);
  }
  render();
}

// Open or close one group in the "By tag" view.
function toggleTagGroupOpen(groupName) {
  if (state.openTagGroups.has(groupName)) {
    state.openTagGroups.delete(groupName);
  } else {
    state.openTagGroups.add(groupName);
  }
  render();
}

// Tapping a tag chip on an idea jumps to that tag's group in the All Ideas tab.
function showTagGroup(tag) {
  if (state.currentTab === "done") state.currentTab = "all";
  state.listView = "tags";
  state.openTagGroups.add(tag);
  render();
  window.scrollTo(0, 0);
}


/* ---- Tag suggestions under the tags box --------------------------------- */

// Tapping a suggested tag adds it to the tags box, or removes it if already there.
function toggleTagInForm(tag) {
  const currentTags = parseTags(els.tagsInput.value);
  const updatedTags = currentTags.includes(tag)
    ? currentTags.filter(existing => existing !== tag)
    : [...currentTags, tag];

  els.tagsInput.value = tagsToText(updatedTags);
  renderTagSuggestions();
}


/* ---- Backup ------------------------------------------------------------- */

// Copies every idea as plain text so it can be pasted into Notes, email, etc.
async function copyAllIdeas() {
  const text = state.ideas.map(ideaToPlainText).join("\n\n— — —\n\n");

  try {
    await navigator.clipboard.writeText(text);
    els.backupMessage.textContent = "Copied. Paste it anywhere to back it up.";
  } catch (error) {
    // Older browsers: fall back to a hidden text box and the old copy command.
    const box = document.createElement("textarea");
    box.value = text;
    document.body.appendChild(box);
    box.select();
    try {
      document.execCommand("copy");
      els.backupMessage.textContent = "Copied.";
    } catch (copyError) {
      els.backupMessage.textContent = "Couldn’t copy.";
    }
    box.remove();
  }
}

function ideaToPlainText(idea) {
  let result = displayTitle(idea) + " (" + formatFullDateTime(idea.createdAt) + ")";
  if (idea.done) result += " [completed]";
  if (idea.tags.length) result += "\nTags: " + tagsToText(idea.tags);
  if (idea.text) result += "\n" + idea.text;
  if (idea.link) result += "\n" + idea.link;
  return result;
}
