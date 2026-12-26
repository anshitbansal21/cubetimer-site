# Cube Timer website

Plain HTML, CSS and JavaScript. No build step, no trackers, no outside code.

- `index.html`: home page. `assets/site.js` runs the scroll animations.
  The cube, timer and lid copy the app's own drawing; the Swift file each comes from is named in the script.
- `privacy/`, `support/`: the pages the app and the App Store link to. Keep their addresses the same.
- `assets/style.css`: all the styles.

When you change `style.css` or `site.js`, raise the `?v=` number after their names in every page, so browsers don't mix old and new files.

Preview: `python3 -m http.server`, then open http://localhost:8000.

Publish: push to `main`. GitHub Pages updates the site in about a minute.
