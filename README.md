# Mind Dump

A small personal idea-capture app. Plain HTML, CSS and JavaScript: no build step and no dependencies.

## Run it
- Quickest: open `index.html` in a browser.
- In VS Code: install the **Live Server** extension, right-click `index.html`, choose **Open with Live Server**.
- Or from a terminal in this folder: `npx serve` (or `python3 -m http.server`).

## Where to change things
```
index.html        the page layout (form, tabs, list area)
css/styles.css    how it looks. Colors are the variables at the very top
js/helpers.js     small utilities: tag parsing, link cleanup, date formatting
js/storage.js     saving and loading ideas (and the shape of an idea)
js/state.js       shared app state + references to the page elements
js/actions.js     what buttons do: save, edit, complete, star, delete, undo, copy
js/render.js      drawing the screen: tabs, list, tag groups, idea cards
js/app.js         wires the buttons to the actions and starts the app
```

Common changes:
- **Change the colors**: edit the variables at the top of `css/styles.css`.
- **Change what a button does**: find it in `js/actions.js`.
- **Change how an idea card looks or what it shows**: `buildIdeaCard` and friends in `js/render.js`.
- **Add a field to ideas** (e.g. a priority): add an input in `index.html`, add it to `els` in `state.js`,
  read it in `saveIdeaFromForm` (`actions.js`), add it to `upgradeSavedIdea` (`storage.js`),
  and show it in `buildCardBody` (`render.js`).

The script files are loaded in order by `index.html`, so a file can only use things defined in the files above it.

## Data
Ideas are saved in the browser's `localStorage` under the key `minddump`. Data is per browser and per address,
so opening the file directly, using Live Server, and a hosted copy each keep a separate list.
Use the "Copy all ideas" button to back up.

## Putting it on an iPhone
Host the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages), open the URL in Safari,
then Share > Add to Home Screen.
