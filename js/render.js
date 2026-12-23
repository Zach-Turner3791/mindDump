/* ==========================================================================
   render.js
   Draws the screen from the current state. render() is called after every
   change. It never changes the ideas themselves, it only shows them.

   Order of this file:
     1. render()                  the main entry point (+ which screen to show)
     2. choosing which ideas to show
     3. drawing the list (plain list or grouped by tag)
     4. drawing one idea card
     5. tag suggestions under the form
   ========================================================================== */


/* ---- 1. Main entry point ------------------------------------------------ */

function render() {
  // First decide which screen to show: loading, sign-in, or the app itself.
  const screen = getScreen();
  els.loadingText.hidden = screen !== "loading";
  els.authScreen.hidden = screen !== "signIn";
  els.appContent.hidden = screen !== "app";
  if (screen !== "app") return;

  els.accountRow.hidden = state.mode !== "cloud" || !state.user;
  els.accountText.textContent = state.user ? "Signed in as " + (state.user.email || "your account") : "";

  const tab = state.currentTab;
  const activeIdeas = state.ideas.filter(idea => !idea.done);
  const completedCount = state.ideas.length - activeIdeas.length;

  // Which screen elements are visible on which tab:
  //   New Ideas -> the form
  //   All Ideas -> search box, List/By tag switch, the list
  //   Completed -> the list only
  els.ideaForm.hidden = tab !== "new";
  els.searchInput.hidden = tab !== "all";
  els.viewSwitch.hidden = tab !== "all";
  els.ideaList.hidden = tab === "new";

  // Highlight the selected tab and show the completed count.
  for (const tabName in els.tabButtons) {
    els.tabButtons[tabName].classList.toggle("selected", tab === tabName);
  }
  els.tabButtons.done.textContent = "Completed" + (completedCount ? " (" + completedCount + ")" : "");

  // Highlight the selected list view; show "★ Starred" only if something is starred.
  els.listViewButton.classList.toggle("selected", state.listView === "list");
  els.tagViewButton.classList.toggle("selected", state.listView === "tags");

  const anythingStarred = activeIdeas.some(idea => idea.starred);
  els.starredButton.hidden = !anythingStarred;
  els.starredButton.classList.toggle("selected", state.starredOnly && anythingStarred);

  if (tab !== "new") renderIdeaList();

  // The little counter next to the Save button.
  els.statusText.textContent = activeIdeas.length
    ? activeIdeas.length + " new idea" + (activeIdeas.length > 1 ? "s" : "")
    : "";

  renderTagSuggestions();
}


// "loading": still checking who is signed in
// "signIn" : cloud mode and nobody is signed in
// "app"    : show the ideas (always the case in local-only mode)
function getScreen() {
  if (state.mode !== "cloud") return "app";
  if (!state.authReady) return "loading";
  return state.user ? "app" : "signIn";
}


/* ---- 2. Choosing which ideas to show ------------------------------------ */

function getIdeasToShow() {
  const tab = state.currentTab;

  if (tab === "done") {
    // Most recently completed first.
    return state.ideas
      .filter(idea => idea.done)
      .sort((a, b) => b.completedAt - a.completedAt);
  }

  // The All Ideas tab: every idea that is NOT completed (completed ideas live on
  // the Completed tab), narrowed by search and the Starred filter.
  const activeIdeas = state.ideas.filter(idea => !idea.done);
  const search = state.searchText.toLowerCase();
  const starredOnly = state.starredOnly && activeIdeas.some(idea => idea.starred);

  return activeIdeas.filter(idea => {
    const searchableText = [idea.title, idea.text, idea.link, idea.tags.join(" ")].join(" ").toLowerCase();
    const matchesSearch = !search || searchableText.includes(search);
    const matchesStar = !starredOnly || idea.starred;
    return matchesSearch && matchesStar;
  });
}


/* ---- 3. Drawing the list ------------------------------------------------ */

function renderIdeaList() {
  const list = els.ideaList;
  list.textContent = "";                       // clear what was drawn before

  const ideas = getIdeasToShow();

  if (ideas.length === 0) {
    list.appendChild(createEl("div", "empty-message", getEmptyMessage()));
    return;
  }

  // The Completed tab is always a plain list.
  const groupByTag = state.currentTab === "all" && state.listView === "tags";
  if (groupByTag) {
    renderTagGroups(list, ideas);
  } else {
    ideas.forEach(idea => list.appendChild(buildIdeaCard(idea)));
  }
}

function getEmptyMessage() {
  if (state.currentTab === "done") return "Completed ideas will show up here.";

  const hasActiveIdeas = state.ideas.some(idea => !idea.done);
  if (hasActiveIdeas) return "Nothing matches.";
  return state.ideas.length ? "All caught up! Finished ideas are on the Completed tab." : "Your ideas will show up here.";
}

// "By tag" view: one collapsible group per tag. An idea with 3 tags appears in 3 groups.
function renderTagGroups(list, ideas) {
  const groupNames = [...new Set(ideas.flatMap(idea => idea.tags))].sort();
  if (ideas.some(idea => idea.tags.length === 0)) groupNames.push(NO_TAG_GROUP);

  groupNames.forEach(groupName => {
    const ideasInGroup = ideas.filter(idea =>
      groupName === NO_TAG_GROUP ? idea.tags.length === 0 : idea.tags.includes(groupName)
    );

    const group = createEl("div", "tag-group");
    group.classList.toggle("open", state.openTagGroups.has(groupName));

    const header = createEl("button", "tag-group-header");
    header.appendChild(createEl("span", "caret", "▸"));
    header.appendChild(createEl("span", "", groupName === NO_TAG_GROUP ? "No tag" : "#" + groupName));
    header.appendChild(createEl("span", "tag-group-count", String(ideasInGroup.length)));
    header.onclick = () => toggleTagGroupOpen(groupName);

    const body = createEl("div", "tag-group-body");
    ideasInGroup.forEach(idea => body.appendChild(buildIdeaCard(idea)));

    group.append(header, body);
    list.appendChild(group);
  });
}


/* ---- 4. Drawing one idea card ------------------------------------------- */

// A card has two parts:
//   header: the always-visible one-line row (tap to open/close)
//   body:   details, link, tags, dates and the action buttons (only when open)
function buildIdeaCard(idea) {
  const isOpen = state.openIdeaIds.has(idea.id);

  const card = createEl("div", "idea-card");
  card.classList.toggle("open", isOpen);
  card.classList.toggle("completed", idea.done);

  card.append(buildCardHeader(idea, isOpen), buildCardBody(idea));
  return card;
}

function buildCardHeader(idea, isOpen) {
  const header = createEl("button", "idea-header");
  header.setAttribute("aria-expanded", isOpen);

  // Completed ideas show when they were completed; others show when they were created.
  const dateToShow = state.currentTab === "done" && idea.completedAt ? idea.completedAt : idea.createdAt;
  const titlePrefix = (idea.done ? "✓ " : "") + (idea.starred ? "★ " : "");

  header.appendChild(createEl("span", "caret", "▸"));
  header.appendChild(createEl("span", "idea-title", titlePrefix + displayTitle(idea)));
  if (idea.link) header.appendChild(createEl("span", "idea-link-icon", "🔗"));
  header.appendChild(createEl("span", "idea-date", formatShortDate(dateToShow)));

  header.onclick = () => toggleIdeaOpen(idea);
  return header;
}

function buildCardBody(idea) {
  const body = createEl("div", "idea-body");

  if (idea.text) {
    body.appendChild(createEl("p", "idea-text", idea.text));
  }

  const link = normalizeLink(idea.link);
  if (link) {
    const anchor = createEl("a", "idea-link", "🔗 " + hostName(link));
    anchor.href = link;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    body.appendChild(anchor);
  }

  if (idea.tags.length) {
    const tagRow = createEl("div", "idea-tags");
    idea.tags.forEach(tag => {
      if (idea.done) {
        // Completed ideas don't appear in the By tag view, so show a plain label.
        tagRow.appendChild(createEl("span", "chip", "#" + tag));
        return;
      }
      const chip = createEl("button", "chip", "#" + tag);
      chip.onclick = () => showTagGroup(tag);
      tagRow.appendChild(chip);
    });
    body.appendChild(tagRow);
  }

  const completedNote = idea.done && idea.completedAt ? "  ·  Completed " + formatShortDate(idea.completedAt) : "";
  body.appendChild(createEl("div", "idea-timestamps", formatFullDateTime(idea.createdAt) + completedNote));

  body.appendChild(buildActionButtons(idea));
  return body;
}

function buildActionButtons(idea) {
  const actions = createEl("div", "idea-actions");

  const completeButton = createEl("button", "complete-button", idea.done ? "↩ Move back" : "✓ Complete");
  completeButton.onclick = () => toggleComplete(idea);

  const starButton = createEl("button", "star-button", idea.starred ? "★ Starred" : "☆ Star");
  starButton.classList.toggle("starred", idea.starred);
  starButton.onclick = () => toggleStar(idea);

  const editButton = createEl("button", "", "Edit");
  editButton.onclick = () => startEditing(idea);

  const deleteButton = createEl("button", "delete-button", "Delete");
  deleteButton.onclick = () => deleteIdea(idea);

  actions.append(completeButton, starButton, editButton, deleteButton);
  return actions;
}


/* ---- 5. Tag suggestions under the form ---------------------------------- */

// Shows every tag used so far as a tappable chip. Tags already in the box are highlighted.
function renderTagSuggestions() {
  const box = els.tagSuggestions;
  box.textContent = "";

  const tagsInForm = parseTags(els.tagsInput.value);
  const allTags = [...new Set(state.ideas.flatMap(idea => idea.tags))].sort();

  allTags.forEach(tag => {
    const chip = createEl("button", "chip", tag);
    chip.classList.toggle("selected", tagsInForm.includes(tag));
    chip.onclick = () => toggleTagInForm(tag);
    box.appendChild(chip);
  });
}
