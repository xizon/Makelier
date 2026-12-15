# Shopify theme slots (data-slot)

Read this only when the user wants a **Shopify theme** (`export:shopify-theme`). Route table, default templates and copy-ready markup for every page: `docs/en/slots-shopify.md`. Every slot with its arguments (shared with WordPress and Shopify only): `docs/en/slots.md`. Export and testing: `docs/en/shopify-theme.md`. The slot syntax is the same as for WordPress, see `knowledge/wp-theme-slots.md`.

## Folder name -> output

| `pages/` folder | Output |
|---|---|
| `page`, `product`, `collection`, `list-collections`, `cart`, `blog`, `article`, `search`, `404`, `password` | `templates/<name>.json` + `sections/main-<name>.liquid` |
| `page-<x>`, `product-<x>`, `collection-<x>`, `blog-<x>`, `article-<x>` | alternate template `<type>.<x>` |
| `customers-login`, `customers-register`, `customers-account`, `customers-order`, `customers-addresses`, `customers-reset-password`, `customers-activate-account` | `templates/customers/<name>.json` + section |
| `parts-header`, `parts-announcement`, `parts-footer` | sections in `header-group` / `footer-group` (not wrapped by templates) |
| `snippets-<name>` | `snippets/<name>.liquid`, used with `part name:<name>` |
| any other folder (`about`) | alternate page template `page.about` |

Folder names may only contain letters, digits, `-` and `_`.

## Default templates: do not write every page

The export adds a default for every standard template the Site has no page for (header, footer, home, product, collection, list-collections, cart, page, blog, article, search, 404, password, the customer account pages, `gift_card.liquid`), so the theme is always complete. Only create the pages the design needs. Start from the example of the page in `docs/en/slots-shopify.md` section 3 (they are the defaults). A page with the same folder replaces the default. `"shopify": { "defaults": false }` in `site.json` turns the set off (only `page` remains; the home page is always written).

## Slots you may use

Only these exist; never invent one (an unknown slot stops the export with a "Did you mean" hint).

- Shared with WordPress: `title`, `permalink`, `image` (`width`, `lazy`), `excerpt` (`length`, `more`), `content`, `date` (`format: long|short|numeric`), `author`, `terms` (`separator`), `posts` (`per` 1-50, `blog`, `id`, `page`) with a repeated `post`, `pagination` (`type`), `no-results`, `site-title` (`link`), `logo` (`width`), `nav` (`menu`), `search-form`, `part` (`name`).
- Product page: `price` (`from`), `compare-price`, `badge` (`type: sale|sold-out`), `vendor`, `sku`, `availability` (`in`, `out`), `gallery` (`width`), `product-form` (the element becomes the form), `variant-picker` (`price`), `quantity`, `add-to-cart` (`soldout`), `buy-buttons`.
- Lists: `products` (`collection:<handle>`, `per`) with `product`, `collections` with `collection` (list-collections only), `filters` (`apply`), `sort-by`, `product-count` (collection and search).
- Cart: `cart-form`, `cart-items` with `cart-item`, `variant-title`, `line-total`, `remove`, `quantity`, `cart-note`, `cart-total`, `update-cart`, `checkout-button`. Empty cart: `no-results`.
- Customer account (classic accounts): `customer-form` (`type`: login, register, recover, reset, activate, guest, storefront), `customer-field` (`name`: email, password, new-password, password-confirmation, first-name, last-name, recover-email, storefront-password), `customer-link` (`type`: login, register, account, addresses), `form-errors`, `form-success`, `logout-link`, `customer-email`, `orders` with `order`, `order-items` with `order-item`, `order-status`, `order-subtotal`, `order-shipping`, `order-total`, `order-address` (`type`).
- Site: `cart-link`, `cart-count` (`hideEmpty`), `account-link`, `store-link` (`type`: home, products, collections, cart, search), `localization` (`type`), `search-suggest` (`limit`, inside the search form), `password-message` (password page).
- A WordPress slot or argument (`comments`, `site-logo`, `image ratio:`, `date format:Y-m-d`) is an error here, and a Shopify one is an error in a WordPress export: a Site is exported to one kind of CMS.
- Not available: `comments`, editing or deleting an address, product recommendations. Do not offer them.

## Rules that differ from WordPress

- `posts` lists articles: on `blog` the blog of the page, on `search` the results, anywhere else it needs `blog:<handle>` (a fixed list, not paginated, so no `pagination` with it). `products` is the same with `collection:<handle>`. There is no `type`, `orderBy` or `sticky`.
- Each loop slot needs its repeated item slot inside it (`post`, `product`, `collection`, `cart-item`, `order`, `order-item`).
- `image` needs an object with an image (article, product, collection, search result, cart line); on a `page` template it is an error.
- `price`, `badge`, `gallery`, `variant-picker`, `product-form` need a product: a `product` template or the item of `products`.
- Cart, order and customer slots only work on their own templates (`cart`, `customers-order`, `customers-account`, ...).
- `nav` copies the classes of the first `ul`, `li` and `a` you write inside it; the menu itself comes from the store (`menu:<handle>`, default `main-menu`).
- `search-form`: the first `<input>` is renamed `q`.
- `part` includes a snippet (`pages/snippets-<name>/`), not a section.
- Header and footer are section groups: do not put `part` for them in templates.
- Plain `{{` / `{%` in static markup is escaped by the exporter; do not write Liquid by hand in pages.

## Theme editor settings

Props of components (`string`, `textarea`, `html`, `image`, `color`; `@label`, `@help`) become section settings automatically; nothing to write in the page. Numbers, booleans, choices and links inside the site stay as built. Arrays become one setting per field (no add / remove).

## After the export

The export prints the commands for the user. Tell them the theme is in `sites/<site>/dist-shopify-theme/<slug>/` and give them the steps of `docs/en/shopify-theme.md` ("Test the theme"):

```
npm run mkl -- export:shopify-theme <site>
shopify auth login
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme dev --store <store>.myshopify.com
```

- The preview asks for the store password: Admin > Online Store > Preferences > Password protection.
- A page of the Site with no Shopify template (`pricing`) is an alternate template `page.pricing`: create a page with that handle in the admin (Sales channels > Online Store > Pages), then open `/pages/pricing?view=pricing`.
- The home page is fixed (`templates/index.json` → `sections/main-index.liquid`); no folder of `pages/` maps to it, `pages/index` and `pages/home` are page templates previewed with `/pages/<slug>?view=<slug>`; the theme name is cut to 25 characters.
- Also needed in the store: menu (`main-menu`), blog and articles, products and collections, logo, classic customer accounts for the account pages. Suggest `--check` (Shopify theme check) after the export.

Keep the slot list here in sync with `core/engines/semantic-html/targets/shopify/slots/` and `slots-specific/`.
