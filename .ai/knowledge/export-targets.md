# Export targets (WordPress, Shopify, ...)

Read this first when the user's request names a CMS or an export, in any language, for a site, a page or a component: "make a site / component that can export to WordPress / Shopify", "做一个 xxx 网站，要能导出 WordPress 主题", "做一个 xxx 组件，支持 Shopify". It decides the target; the rules for the task itself stay in the skills.

## 1. Recognize the target (never ask what the user already said)

| The request mentions | Target | Command | Output |
|---|---|---|---|
| WordPress / WP / blog / CMS / theme / Customizer / 博客 / 主题 | `wp-theme` | `npm run mkl -- export:wp-theme <site>` | `sites/<site>/dist-wp-theme/<slug>/` (+ `doc/`) |
| WordPress block / Gutenberg / plugin / 区块 / 插件 | `wp-blocks` | `npm run mkl -- export:wp-blocks <site>` | `sites/<site>/dist-wp-blocks/` |
| Shopify / online store / shop / store / 独立站 / 网店 / 商城 / 店铺 / 电商 / 跨境 | `shopify-theme` | `npm run mkl -- export:shopify-theme <site> [--check]` | `sites/<site>/dist-shopify-theme/<slug>/` (+ `<slug>-doc/`) |
| HTML editor / 可视化编辑器 | `html-ed` | `npm run mkl -- export:html-ed <site>` | see `docs/en/plugins.md` |
| React | `react` | `npm run mkl -- export:react <site>` | see `docs/en/react-integration.md` |
| nothing | `static` | `npm run build -- <site>` | `dist/` |

Run `npm run mkl -- help` once: the command must be listed. If it is not, tell the user and continue as `static` only if they agree.

Ambiguity (decide, do not interrogate; at most one question, with a recommendation):

- "WordPress" for a **site**: `wp-theme`. For a **component alone**: build it normally (same files for every target) and verify with `export:wp-blocks`; mention that the same component also shows in the `wp-theme` Customizer. Use `wp-theme` only if the user wants a whole theme.
- "Shopify" for a **component alone**: there is no component-only Shopify export, a component is exported as part of a page. Build the component, then place it on a page (an existing one, or a demo page named for the component) and run `export:shopify-theme`. Say so in the report.
- **WordPress and Shopify together**: a Site is exported to one kind of CMS (a Shopify slot is an error in a WordPress export and the other way round), and the page folder names differ. Recommend one Site per CMS (`create:site`), sharing slot-free components through `reuse-cross-site` (confirm first). A Site with no `data-slot` at all can serve both, but its pages still need the folder names of each target.
- Several exporters named ("WordPress theme and blocks"): they can share one Site (`wp-theme` + `wp-blocks`).

Record the target in your plan and in the report.

## 2. What differs per target

| | static | `wp-theme` | `shopify-theme` |
|---|---|---|---|
| Page folders | any name | route table in `docs/en/slots-wp.md` (`front-page`, `single`, `page-<x>`, ...) | route table in `docs/en/slots-shopify.md` (`product`, `cart`, `page-<x>`, ...) |
| Header / footer | placed in every page | `parts-header` / `parts-footer`, included automatically | `parts-header` / `parts-footer`, section groups of the layout: **never place them inside pages** |
| Home page | `home` / any | `front-page` | **fixed** (`templates/index.json`); a designed `home` is a page template, never create `pages/index` |
| Dynamic data | none | `data-slot` (posts, comments, ...) | `data-slot` (products, cart, customer, ...) |
| Missing pages | n/a | n/a | defaults added for every standard template: create only the pages the design needs |
| Details | `.ai/knowledge/page-rules.md` | `.ai/knowledge/wp-theme-slots.md` | `.ai/knowledge/shopify-theme-slots.md` |

## 3. Components for a CMS target

- Build the component as usual (`create-component`): same files, same rules, for every target.
- Editable content goes through props, with defaults and `@control` tags (`component-rules.md`, Editor controls). They become Customizer controls (`wp-theme`), block attributes (`wp-blocks`) and theme editor settings (`shopify-theme`).
- Shopify turns only `string`, `textarea`, `html`, `image` and `color` props into settings, and only when the value is visible in the markup. Numbers, booleans, choices, links and video stay as built: do not put the copy a merchant should edit in those.
- Sample content: neutral defaults or `[TO FILL: ...]`. Never invent facts.
- `data-slot` only in a component that stands for dynamic CMS data (post list, product grid, header with menu and cart). Take the markup from the matching example (`docs/en/slots-wp.md` section 2 or `docs/en/slots-shopify.md` section 3) and use only slots listed in `docs/en/slots.md`. A component with slots belongs to one CMS: say so in its `manifest.json` description and in `examples.md` (for example "Shopify only").
- Never hand-write Liquid or PHP in a template. `{{` / `{%` in static markup is escaped by the exporter.
- Browser code stays in `controller.ts`; the exporters load the built scripts and styles for you.

## 4. Pages for a CMS target

- Use the folder names of the target's table (section 2). The scaffolded directory name must match exactly; fix the page name in the command, never rename by hand.
- Shopify: marketing pages (`home`, `about`, `pricing`, `contact`) are page templates previewed with `/pages/<slug>?view=<slug>` (a page with that handle must exist in the store admin). Commerce pages (`product`, `collection`, `cart`, `blog`, ...) only when the design needs them; start from the example in `docs/en/slots-shopify.md` section 3, which is the default.
- WordPress: a page without `data-slot` stays editable in the Customizer; a page with slots is compiled to a template.

## 5. Export and verify

1. `npm run build -- <site>` and `npm run typecheck` first.
2. Run the export command of the target (`--check` for Shopify). Red errors (unknown slot, slot on the wrong template) stop the export: fix the page or component and rerun. Yellow warnings: fix or list them.
3. List the output folder and compare it with the pages and components you made.
4. Both theme exports also write documentation (`dist-wp-theme/<slug>/doc/`, `dist-shopify-theme/<slug>-doc/`): tell the user where it is.
5. Do not run `shopify theme dev`, `shopify auth login` or any `dev` / `preview`; they need a store, a login or port 3000. Give the user the steps from `shopify-theme-slots.md` ("After the export") or `docs/en/wp-theme.md`.

Report: target, command that ran and its result, theme and doc folders, placeholders still to fill, warnings.
