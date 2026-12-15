# 15. Shopify theme

`npm run mkl -- export:shopify-theme [site] [--no-build] [--check]` exports a Site as a Shopify
Online Store 2.0 theme to `sites/<site>/dist-shopify-theme/<slug>/`.

It uses the same Semantic HTML engine as the WordPress export: a page marked with `data-slot` is compiled,
here to Liquid. This page is about the export itself: what you get, how to try it, how to edit it in the theme editor.

| Looking for | Where |
|---|---|
| Which folder of `pages/` becomes which template, copy-ready markup for each page | [Shopify slots](slots-shopify.md) |
| Every slot and its arguments (shared with WordPress, and Shopify only) | [Slots](slots.md) |
| The WordPress counterpart | [WordPress theme](wp-theme.md) |

## What you get

- `templates/*.json` and `sections/main-<name>.liquid`: one template and one section for each page of the Site.
- A **complete theme**: what the Site has no page for is added from default templates (home, product, collection,
  cart, blog, search, customer account, ... see [Default templates](#default-templates)).
- `layout/theme.liquid` with the header and footer as section groups, `config/settings_schema.json`,
  `locales/en.default.json`, and a flat `assets/` (Shopify has no folders there).
- `README.md` that lists the templates, the alternate templates and what was added.
- A **documentation** of the theme (`<slug>-doc/index.html`, next to the theme folder): see [Documentation](#documentation).

## Default templates

Like the WordPress export, the Shopify export never produces a half theme: for every standard template the Site has
no page for, it adds a default, written with the same slots a page would use (the markup is the example of each
page in [Shopify slots](slots-shopify.md#3-examples-copy-and-paste)). A Site with a single page gets header, footer,
home, product, collection, all collections, cart, page, blog, article, search, 404, password, the seven customer account pages
and `gift_card.liquid`. They load the CSS and JS all your pages share, and `assets/mkl-defaults.css`, a neutral base
style for the `mkl-` classes.

- A page of your Site with the same folder (`pages/product`, `pages/cart`, ...) replaces the default.
- **The home page is fixed.** `templates/index.json` and `sections/main-index.liquid` (the store name and eight products of the `all` collection) are always written, and no page of the Site is mapped to them: `pages/index` and `pages/home` are page templates like the others, previewed with `/pages/<slug>?view=<slug>` (see [Open the other pages](#3-open-the-other-pages)).
- `"shopify": { "defaults": false }` in `site.json` adds only the plain page (`page`), which a theme cannot work without.
  The fixed home page is always written, so the preview never answers 404.
- The README of the exported theme lists which templates were added.

### Theme name

The theme name (`theme_name` in `config/settings_schema.json`) can have at most 25 characters, or the Shopify CLI
refuses the theme. A longer name is replaced by the slug with a capital letter (`official` → `Official`); set
`"shopify": { "themeName": "..." }` in `site.json` to choose it (it is cut to 25 as well). The names of sections
in the theme editor are cut to 25 characters too.

## Files, URLs and assets

- `assets/` is flat in Shopify. Files of `dist/` get a flat name (a duplicate gets its folder in the
  name); `url()` in CSS and module paths in JS ("./chunks/a.js") are rewritten to match.
- `{{` and `{%` in static markup are printed as text.
- Links to other pages become store links (`about.html` → `/pages/about`, home → `routes.root_url`).
- Shared CSS and JS are loaded by `layout/theme.liquid` for every page; the rest only on the
  templates that need it.

## Theme editor settings (from component props)

A component's props (`string`, `textarea`, `html`, `image`, `color`, with `@label`, `@help` and `@control`) become settings of the
section of the page, so a merchant can change them in the theme editor. The current value is the default; the
place where it is shown is replaced by `{{ section.settings.<id> }}`.

- Text, long text, HTML, hex colors (also inside `style=""`) and images (image picker; the built image stays the fallback) are supported.
- Arrays and objects are flattened into one setting per field (`Items › 2 › Title`, up to 12 items). A merchant can edit
  the items that exist but not add or remove them.
- Numbers, booleans, choices, video, icon and links inside the site stay as built: they change the structure of the markup or
  point to other addresses in Shopify.
- A value that cannot be found in the markup is not offered, so no setting changes nothing. What stayed as built is listed in the theme's `README.md`.
- Everything of a page is one section. `theme check` warns (`ExcessiveSettingsCount`) when a section has more than 40 settings; it is a recommendation,
  the editor works.

## Test the theme

### 1. Once: Shopify CLI, a store, the store password

- Install the CLI: `npm i -g @shopify/cli`
- You need a store to preview in. A free development store from a Shopify Partners account is enough
  (create it from the Stores section of your Partner dashboard). Note its address: `theme-test-xxxxxxxx.myshopify.com`.
- **Find (set) the store password.** The preview asks for it, because a development store is password protected:
  1. Open Shopify Admin of the store.
  2. Go to **Online Store > Preferences**.
  3. Find **Password protection > Password**.
  4. Enter a password you will remember and save.

### 2. Export, log in, preview

```
npm run mkl -- export:shopify-theme <site>
shopify auth login
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme dev
```
or

```
shopify theme dev --store theme-test-xxxxxxxx.myshopify.com
```

(`--check` after the site name also runs Shopify's `theme check` on the result; see below.)
The export prints these commands again with your paths, and one address for each alternate template.

`shopify auth login` opens a browser to log in. `shopify theme dev` uploads the theme as a temporary development
theme and prints:

```
[1] http://127.0.0.1:9292                                                       local preview (reloads on change)
[2] https://<store>.myshopify.com/?preview_theme_id=<id>                        the same theme on the store, to share
[3] https://<store>.myshopify.com/admin/themes/<id>/editor?hr=9292              the theme editor
[4] http://127.0.0.1:9292/gift_cards/[store_id]/preview                         gift card preview (not used)
```

Open **[1]** and enter the store password when asked. The home page (the fixed one, not a page of your Site) is there, and so is every standard page of a store (cart, search, 404, login ...): see [Default templates](#default-templates).

### 3. Open the other pages

Every page you designed in Makelier, `home` and `index` included, is shown this way. A page of the Site that has no template of its own (`home`, `pricing`, `privacy`, ...) is exported as an *alternate*
template, `templates/page.<name>.json`. Shopify shows a page only when it exists in the admin, so:

1. In the admin go to **Sales channels > Online Store > Pages > Add page**.
2. Title it with the name of the template (`Pricing`): Shopify makes the handle from the title, so it becomes `pricing`.
   Another title also works if you set the handle to `pricing` in the page's search engine listing (Edit). Save.
3. Open it locally with the template chosen in the address:
   `http://127.0.0.1:9292/pages/pricing?view=pricing` (for `pages/home`: `http://127.0.0.1:9292/pages/home?view=home`)

`?view=<name>` picks `page.<name>` for any page, so no further setting is needed to look at it. To make it permanent, choose
**Theme template > page.pricing** in the page's editor; then `/pages/pricing` alone works.

Without the page in the admin the address answers 404. The same applies to the other kinds: products
(`/products/<handle>?view=<name>`), collections, blogs and articles need to exist in the store.

### 4. Check the files

```
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme check
```

> `npm run mkl -- export:shopify-theme <site> --check` runs Shopify's `theme check` on the result and fails (exit code 1)
on errors. It needs `npm i -D @shopify/theme-check-node` (already in `devDependencies`); without it the step is
skipped.


### Add this to the store, or the pages look empty

- a menu with the handle used by `nav menu:<handle>` (default `main-menu`), with a few links;
- a blog, with articles, and its handle for `posts blog:<handle>`;
- products and collections (handle for `products collection:<handle>`); for the filters, set them up in the Search & Discovery app;
- a logo in the theme settings, when a page uses the `logo` slot;
- classic customer accounts (Settings > Customer accounts) for the customer pages.


### 5. Testing Theme Customization Features

Once development is complete, you need to upload the theme to your Shopify admin panel and push it to your store. Run the following commands to upload your local theme to the Shopify admin’s theme library as a new, unpublished theme:

```
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme push --unpublished
```


### FAQ

| What you see | Why |
|---|---|
| `theme_name is too long (max 25 characters)` | Fixed: the name is now truncated to 25 characters (see [Default Template](#默认模板)); just re-export. |
| `http://127.0.0.1:9292` shows 404 | Fixed: the theme now always includes `templates/index.json`; just re-export. |
| `http://127.0.0.1:9292` does not show my `home` page | By design: the home page is fixed. Create the page `home` in the admin and open `/pages/home?view=home`. |
| `/pages/pricing?view=pricing` returns 404 | This page does not exist in the admin yet (see step 3). |
| The page only shows plain headings and text | The URL is missing `?view=<name>`, and the page is assigned a different theme template. |
| The menu is empty | There is no menu with this handle in the store. |

## Documentation

Like the WordPress export, the Shopify export writes the documentation of the theme, as a single HTML page with the same
look: `sites/<site>/dist-shopify-theme/<slug>-doc/index.html` (Bootstrap and highlight.js are copied beside it, so it works offline).

It sits **next to** the theme folder, not inside it, because Shopify only accepts its own folders (`assets`, `config`,
`layout`, `locales`, `sections`, `snippets`, `templates`) in a theme. Zip the theme folder for the store, and hand out the
documentation folder with it.

Sections: introduction, requirements, installation (admin upload and Shopify CLI), previewing (with `?view=`), the home
page, the menu, **Customizing Your Pages** (for each page of the Site: its template, its preview address and the theme
editor settings made from the props of its components), credits and support. The author, e-mail and website come from `author` in `site.json`.
The text is in `core/doc/shopify/config.json`.
