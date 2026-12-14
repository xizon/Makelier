# 14. WP theme


`npm run mkl -- export:wp-theme [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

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

## Pages and the Posts page

On activation the theme creates one WordPress page per exported page (same slug) and makes the exported
home page the static front page. It also creates a **Blog** page and selects it as the **Posts page**
(Settings > Reading), so the blog has its own URL. The slug is `blog`; if an exported page already uses
it, the next free one of `posts`, `news`, `articles` is taken. Pages that already exist are never
changed, and a Posts page you have set yourself is kept.

## Translation

The theme is written in English. Every visible string is `__( 'text', '<slug>' )`, and
`load_theme_textdomain()` points to the theme's `languages/` folder (`Domain Path: /languages`), as in
the WordPress Theme Handbook. No language is bundled.

To translate: copy `languages/<slug>.pot` to `languages/<locale>.po` (for example `fr_FR.po`), translate it
with Poedit or Loco Translate, and save the `<locale>.mo` next to it. The `.pot` is generated on every
export from the theme's PHP files.

## `data/pages/<slug>.html`

The exported page bodies are formatted with Makelier's own HTML formatter (the same one as the Site
build), so they are readable and diff-friendly. Turn it off with `build.html.beautify: false` in
`makelier.config.ts`.

## Templates and parts (data-slot)

Pages with `data-slot` (single, archive, 404, header, footer, ...) are compiled to `templates/` and `parts/`; the page examples and the route table (which folder becomes which template)
are in [WordPress slots](./slots-wp.md), every slot with its arguments in [Slots](./slots.md).

A page you do not write gets the default of the theme (`templates/index.html`, `single`, `archive`, `page`, `search`,
`404` and the `header` / `footer` parts), so the theme is always complete.

The same engine exports a Shopify theme: [Shopify theme](./shopify-theme.md).
