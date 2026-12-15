# Site blueprints (base demo site)

The fixed component list, page list and tokens used by `.ai/skills/scaffold-site-demo/SKILL.md` to build a complete base site in one pass. Read it only for that skill. Slot syntax and the full slot list live in `docs/en/slots.md`; `docs/en/slots-wp.md` section 2 holds the reference markup for every WordPress page named below (`2.x` in the tables).

## Modes

| Mode | Result | Pages built |
|---|---|---|
| `static` | A plain multi-page HTML site (`dist/`) | the **Static pages** table |
| `wp-theme` | A WordPress block theme (`export:wp-theme`) | the **WordPress pages** table |
| `shopify-theme` | A Shopify Online Store 2.0 theme (`export:shopify-theme`) | the **Shopify pages** table |
| `both` | One Site serving static and WordPress | all components once, both page sets |

Default: `wp-theme` when the user says WordPress / theme / blog / CMS, `shopify-theme` when the user says Shopify / store / shop / 商城 / 独立站, otherwise `static`. See `.ai/knowledge/export-targets.md`. A Site never serves WordPress and Shopify at once (the slots differ): use one Site per CMS.

## Slot-ready components

The table below is the **WordPress** variant. For `shopify-theme` use the Shopify table after it: same component names, but the slots come from `docs/en/slots-shopify.md` section 3 and a WordPress slot is an error in a Shopify export.

Components are shared by both modes. Where a component represents WordPress dynamic content, its `template.tsx` carries the `data-slot` attributes from `docs/en/slots-wp.md` section 2. In `static` mode the attributes are harmless and the sample content is simply shown. Rules:

- Take the markup structure from the matching `docs/en/slots-wp.md` example, convert `class` to `className`, and swap the generic class names for the Site's own classes (Tailwind utilities first, namespaced custom classes second, per `style-rules.md`).
- Sample content comes from props with neutral defaults. Never invent facts (names, prices, addresses, statistics): use `[TO FILL: ...]` placeholders.
- No browser code in templates. The demo needs no animation: leave each scaffolded `controller.ts` as the generated no-op `mount`, unless the user asked for motion.

| Component | Props (all with defaults) | Slots inside | Used by |
|---|---|---|---|
| `site-header` | `brand`, `links[]{label,href}`, `searchPlaceholder` | `site-logo` `site-title` `nav` `search-form` (2.1) | all pages / `parts-header` |
| `site-footer` | `brand`, `tagline`, `links[]`, `copyright` | `site-title` `site-tagline` `nav` (2.2) | all pages / `parts-footer` |
| `hero-banner` | `title`, `subtitle`, `ctaLabel`, `ctaHref`, `image` | none | home, about, front-page, page-about |
| `feature-grid` | `heading`, `items[]{title,text}` | none | home, about, services, front-page, page-about |
| `cta-banner` | `title`, `text`, `buttonLabel`, `buttonHref` | none | home, about, contact, front-page, page-about |
| `contact-info` | `heading`, `items[]{label,value}` | none | contact, page-contact |
| `post-list` | `heading`, `perPage`, `layout` (`grid-3` / `list`), `sampleCount`, `showEmptyState` | `posts` `post` `permalink` `image` `date` `terms` `title` `excerpt` `pagination` `no-results` (2.3, 2.6, 2.7) | blog, archive, search, default |
| `archive-heading` | `variant` (`archive` / `search`) | `archive-title` `term-description` `search-form` (2.6, 2.7) | archive, search |
| `article-view` | none required | `terms` `title` `author` `date` `comments-count` `image` `content` `prev-post` `next-post` `comments` `comment` `comment-form` (2.4) | single, blog-post |
| `page-article` | none required | `title` `image` `content` (2.5) | page |
| `not-found` | `title`, `text` | `search-form` (2.8) | 404 |

`post-list` renders `sampleCount` (default 3) sample cards, every one marked `data-slot="post"`; WordPress uses the first one.

### Shopify variant (`shopify-theme`)

Components without slots (`hero-banner`, `feature-grid`, `cta-banner`, `contact-info`) are the same. Their `string`, `textarea`, `html`, `image` and `color` props become theme editor settings, so keep the editable copy in such props.

| Component | Props (all with defaults) | Slots inside | Used by |
|---|---|---|---|
| `site-header` | `brand`, `links[]{label,href}`, `searchPlaceholder` | `logo` `nav` `search-form` `account-link` `cart-link` `cart-count` (3.1) | `parts-header` |
| `site-footer` | `brand`, `tagline`, `links[]`, `copyright` | `site-title` `nav menu:footer` (3.2) | `parts-footer` |
| `product-grid` | `heading`, `collection` (handle, default `all`), `perPage` (default 4), `sampleCount` | `products` (`collection:<handle> per:<n>`) `product` `permalink` `image` `title` `price` `compare-price` (card markup of 3.5) | `home` |

`products` outside a `collection` template needs `collection:<handle>` (a fixed list, no pagination): build the attribute from the props, for example ``data-slot={`products collection:${collection} per:${perPage}`}``. `product-grid` renders `sampleCount` sample cards, each marked `data-slot="product"`; Shopify uses the first one.

## Static pages (`static` / `both`)

Every page places `site-header` first and `site-footer` last. Link pages with `./<output>.html`; every target must exist in `page-index.json`.

| Page folder | Components in order (between header and footer) |
|---|---|
| `home` | `hero-banner`, `feature-grid`, `post-list` (`perPage` 3), `cta-banner` |
| `about` | `hero-banner` (compact), `feature-grid`, `cta-banner` |
| `services` | `feature-grid`, `cta-banner` |
| `blog` | `post-list` (`grid-3`) |
| `blog-post` | `article-view` |
| `contact` | `contact-info`, `cta-banner` |
| `404` | `not-found` |

## WordPress pages (`wp-theme` / `both`)

Folder names are the route table of `docs/en/slots-wp.md` section 1 and must match exactly.

| Page folder | Becomes | Components | Notes |
|---|---|---|---|
| `parts-header` | `parts/header.html` | `site-header` | Included in every template automatically |
| `parts-footer` | `parts/footer.html` | `site-footer` | Same |
| `front-page` | static front page | `hero-banner`, `feature-grid`, `cta-banner` | **No `data-slot`**, so it stays editable in the Customizer. Offer a variant with a latest-posts block only if asked (`post-list` with `inherit:false`, see 2.10); that variant is compiled to a template and is no longer Customizer-editable |
| `page-about` | WordPress page | `hero-banner` (compact), `feature-grid`, `cta-banner` | No `data-slot`: Customizer page |
| `page-contact` | WordPress page | `contact-info` | No `data-slot`: Customizer page |
| `page` | `templates/page.html` | `page-article` | Generic template of all other pages |
| `blog` | `templates/home.html` | `post-list` (`grid-3`) | Posts page |
| `default` | `templates/index.html` | `post-list` (`list`) | Final fallback |
| `single` | `templates/single.html` | `article-view` | |
| `archive` | `templates/archive.html` | `archive-heading`, `post-list` (`list`) | Also serves category, tag, author, date |
| `search` | `templates/search.html` | `archive-heading` (`search`), `post-list` (`showEmptyState`) | |
| `404` | `templates/404.html` | `not-found` | |

Header / footer placement:

- Compiled templates get the header and footer parts automatically. Do **not** also place `site-header` / `site-footer` inside `single`, `archive`, `search`, `404`, `blog`, `default`, `page`.
- For the slot-free Customizer pages (`front-page`, `page-*`), place nothing extra at first. After the first export, open the generated `dist-wp-theme/<slug>/` files and check the header and footer appear exactly once on those pages. If not, fix the placement and say so in the report. Do not assume.
- Only the slots listed in `docs/en/slots.md` may be used. Do not add `$slotAttribute` or a `wp-theme-map.config.json` unless a real conflict or a custom route is needed.

## Shopify pages (`shopify-theme`)

Folder names are the route table of `docs/en/slots-shopify.md` section 1 and must match exactly. The export adds a default for every other standard template, so build only these.

| Page folder | Becomes | Components | Notes |
|---|---|---|---|
| `parts-header` | `sections/header.liquid` (header group) | `site-header` | In the layout of every template: do **not** place it in the pages |
| `parts-footer` | `sections/footer.liquid` (footer group) | `site-footer` | Same |
| `home` | `templates/page.home.json` | `hero-banner`, `feature-grid`, `product-grid` (`collection` `all`, `perPage` 4), `cta-banner` | A page template. The store home is a fixed default template: never create `pages/index`. Preview: `/pages/home?view=home` |
| `about` | `templates/page.about.json` | `hero-banner` (compact), `feature-grid`, `cta-banner` | Preview: `/pages/about?view=about` |
| `contact` | `templates/page.contact.json` | `contact-info`, `cta-banner` | Preview: `/pages/contact?view=contact` |

Only when the user wants a designed commerce page: `product`, `collection`, `cart`, `blog`, `article`, `search`, `404`, ... Start from the example in `docs/en/slots-shopify.md` section 3 (it is the default), restyle it, keep the slots. Never write `data-slot` on a `home` / `about` / `contact` page except the `products` list above.

## Default tokens

Used when no solution pack was matched. Write them into the Site's `src/styles/tailwind.css` following `style-rules.md` (read the prefix first). A matched pack's tokens replace these.

```css
@theme {
  --color-bg: #ffffff;
  --color-surface: #f6f7f9;
  --color-text: #1b1f24;
  --color-text-muted: #5b6470;
  --color-primary: #2f5bea;
  --color-primary-contrast: #ffffff;
  --radius-card: 8px;
  --font-heading: "Inter", system-ui, sans-serif;
  --font-body: "Inter", system-ui, sans-serif;
}
```

Responsive: single column below 768px; post grids go 3 → 2 → 1 columns; the header collapses through the `nav overlay:mobile` slot (WordPress) or wraps its links (static).

## Done when

- All components of the chosen mode exist, each with `examples.md`, and every page in the matching table exists.
- Quick checks (`cli.md`), `npm run build -- <site>` and `npm run typecheck` ran and passed.
- `wp-theme` / `both`: `npm run mkl -- export:wp-theme <site>` ran with no red errors, and `dist-wp-theme/<slug>/templates/` contains the templates of the table above.
- `shopify-theme`: `npm run mkl -- export:shopify-theme <site> --check` ran with no red errors, and `dist-shopify-theme/<slug>/templates/` contains `page.home.json`, `page.about.json`, `page.contact.json` besides the fixed `index.json` and the defaults.
