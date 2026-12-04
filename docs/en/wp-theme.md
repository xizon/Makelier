# \[Additional Notes\] WP theme


`npm run export:wp-theme -- [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

A block theme laid out like Twenty Twenty-Five (`style.css`, `theme.json`, `templates/`, `parts/`,
`patterns/`, `functions.php`, `readme.txt`, `screenshot.png`) whose page content is edited with the
**Customizer panel**.

## Data flow

At runtime PHP reads `data/project.json` and registers, per page, a panel; per Block instance, a
section; per attribute, a setting `mkl_x[page][block][attr]` and a control. Rendering:

* **Customizer preview** – PHP prints the exported page. `assets/js/customizer-preview.js` re-renders
  the changed Block with the page's own Template (`rerenderBlock()` of the HTML Editor) and keeps a
  rendered snapshot of the page.
* **Publish** – the snapshot travels to the pane (`makelier-snapshot` message), is stored with the
  attributes (option `<prefix>_html__<slug>`, not autoloaded).
* **Front end** – PHP prints the snapshot (or the exported page when nothing was edited / the
  snapshot belongs to an older export).
