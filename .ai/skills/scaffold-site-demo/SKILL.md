---
name: scaffold-site-demo
description: One-pass creation of a complete base demo website, a static multi-page HTML site, a WordPress block theme or a Shopify theme. Creates the Site, the shared components and every standard page from a fixed blueprint, then builds (and for WordPress exports the theme). Use when the user asks to "create a WordPress site/theme", "build a Shopify store/theme", "build a static website", "generate a starter/demo site", or wants a whole site scaffolded rather than one page or component. Do not use for a single page or component (create-page / create-component), or when a business type is given and the user wants a designed site (wizard-generate-site, then use this skill's blueprint for the page set).
---

# Scaffold a full demo site (static, WordPress or Shopify)

Talk to the user in the language they write in. Everything here follows `AGENTS.md`; the export target is decided by `.ai/knowledge/export-targets.md` (read it with the blueprint); this skill only sequences the existing skills (`find-component`, `create-component`, `create-page`) over a fixed blueprint: `.ai/knowledge/site-blueprints.md`. Read that file first.

## 1. Settle target and mode (at most 2 questions, one message)
Skip anything the user already said.
- **Mode**: `static` (plain HTML pages), `wp-theme` (WordPress block theme), `shopify-theme` (Shopify Online Store 2.0 theme), or `both` (= static + wp-theme). Take it from the request (`export-targets.md` section 1): WordPress, blog or CMS → `wp-theme`; Shopify, store, shop, 商城, 独立站 → `shopify-theme`; nothing → `static`. Ask only when it is truly open, and accept "ok" / "you decide". WordPress and Shopify cannot share one Site: follow the ambiguity rules in `export-targets.md`.
- **Site**: use the named Site or the only Site in `sites/` (list it with a tool first). If none exists, or the user wants a new one, ask for a name (kebab-case) and a Tailwind prefix, and offer defaults (`my-site`, a 2 to 4 letter prefix). Never guess an existing Site when several exist.

For `wp-theme` / `both` / `shopify-theme`, check the export command exists: `npm run mkl -- help` must list `export:wp-theme` or `export:shopify-theme`. If it does not, tell the user and continue in `static` mode only if they agree.

## 2. Style source
- If the user gave a business type, match a pack as in `wizard-generate-site` (frontmatter only) and use its tokens and section hints.
- Otherwise use the default tokens in `site-blueprints.md`.

## 3. Create the Site
1. New Site: `npm run create:site -- <name> --prefix <p>` (never hand-write `site.json` / `package.json`; never create `site.html`).
2. `npm run build -- <site>` once to generate the index files.
3. Read `src/styles/tailwind.css` for the prefix, then add the tokens following `.ai/knowledge/style-rules.md`.

## 4. Components
For each component in the blueprint table of the chosen mode:
1. `find-component` first. Reuse a matching one; otherwise
2. `npm run create:component -- "<Name>" --site <site> [--prefix <p>]`, then edit the generated files per `create-component` (full three-layer form, `examples.md` required, a no-op `mount` is fine).
3. Components with slots: build the markup from the matching example in `docs/en/slots-wp.md` section 2 (`wp-theme`) or `docs/en/slots-shopify.md` section 3 (`shopify-theme`); see "Slot-ready components" in the blueprint. Use only slots and arguments listed in `docs/en/slots.md`; never invent one.

Write placeholders as `[TO FILL: ...]`. Never invent facts.

## 5. Pages
For each page in the blueprint table of the chosen mode:
1. `npm run create:page -- "<Page Name>" --site <site> [--prefix <p>]`. WordPress and Shopify folder names must come out exactly as in the table (`front-page`, `parts-header`, `404`, `page-about`, `home`, ...); check the created directory name and `manifest.json` `name`, and fix the page name in the command if they differ. Never rename by hand.
2. Edit `index.tsx` (components in the blueprint order, correct imports), `manifest.json` (`output`, `bodyClass`, `seo.title`, `seo.description`; no `entry`) and `style.css`, per `create-page`.
3. `static` / `both`: links between pages use `./<output>.html`.

Do pages and components in batches; do not build between every file.

## 6. Validate
1. Quick checks from `.ai/knowledge/cli.md` (print nothing).
2. `npm run build -- <site>`, then `npm run typecheck`. Fix errors from this change; do not edit build configuration.
3. `wp-theme` / `both`: `npm run mkl -- export:wp-theme <site>`.
   - Red errors (unknown slot, wrong position, missing `post`) stop the export: fix the page or component and run it again.
   - Yellow warnings: fix them or list them in the report.
   - List `sites/<site>/dist-wp-theme/<slug>/templates/` and `parts/`; compare with the blueprint table.
   - Check the header and footer appear once on `front-page` / `page-*`, as described in the blueprint.
4. `shopify-theme`: `npm run mkl -- export:shopify-theme <site> --check`.
   - Red errors stop the export (unknown slot, slot on a template that cannot give it): fix and rerun. Yellow warnings: fix or report.
   - List `sites/<site>/dist-shopify-theme/<slug>/templates/` and `sections/`; compare with the blueprint table. The fixed `templates/index.json` and the default templates are expected extras.
   - The header and footer come from the section groups: they must not appear inside the page sections.
5. Do not start `dev` / `preview`, do not run `shopify theme dev`, and do not install anything into a WordPress or Shopify site.

## 7. Report
State: mode, Site, components reused vs created, pages created, files changed, build / typecheck / export results (only what actually ran), placeholders still to fill, warnings. For WordPress, tell the user the theme folder is `sites/<site>/dist-wp-theme/<slug>/` and that they install it by putting the folder (zipped) in WordPress under Appearance > Themes > Add New > Upload Theme, or in `wp-content/themes/`. Offer next steps: edit styles, add a latest-posts block to the home page, add category / tag / author templates from `docs/en/slots-wp.md` section 2.
For Shopify, tell the user the theme is `sites/<site>/dist-shopify-theme/<slug>/`, the documentation is `sites/<site>/dist-shopify-theme/<slug>-doc/index.html`, and give the preview steps from `.ai/knowledge/shopify-theme-slots.md` ("After the export"): the designed pages open at `/pages/<slug>?view=<slug>` after a page with that handle exists in the admin. Offer next steps: product, collection and cart pages from `docs/en/slots-shopify.md` section 3, the theme editor settings that come from component props.
