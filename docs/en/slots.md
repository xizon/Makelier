# \[Additional Notes\] Semantic slots: the slot reference

Makelier compiles the SSR-rendered HTML of `pages/` into the templates of a CMS theme, following `data-slot`. A page marked with slots becomes a dynamic template (an article, a product, a cart ...); the markup, classes and design stay yours.

This page lists **every slot**: the ones both targets have, the WordPress ones and the Shopify ones. The route tables and copy-ready page examples are on one page for each target.

| Target | Command | Route table and page examples | Export guide |
|---|---|---|---|
| WordPress block theme | `npm run mkl -- export:wp-theme <site>` | [WordPress slots](slots-wp.md) | [WordPress theme](wp-theme.md) |
| Shopify theme (Online Store 2.0) | `npm run mkl -- export:shopify-theme <site>` | [Shopify slots](slots-shopify.md) | [Shopify theme](shopify-theme.md) |

The compiler is in `core/engines/semantic-html/` and is not tied to one CMS; each target has its own slots (`targets/wp/`, `targets/shopify/`) and route table. Pages without `data-slot` are exported as before.

## 1. Which slots exist where

| | Slots |
|---|---|
| **Both** (same name, same meaning) | `posts` `post` `pagination` `no-results` `title` `permalink` `image` `excerpt` `content` `date` `author` `terms` `site-title` `nav` `search-form` `part` |
| **WordPress only** | `archive` `single` `page` `archive-title` `term-description` `author-name` `author-bio` `avatar` `comments-count` `comments-link` `prev-post` `next-post` `prev-post-title` `next-post-title` `comments` `comment` `comments-title` `comment-content` `comment-reply` `comment-edit` `comment-form` `site-tagline` `site-logo` |
| **Shopify only** | products, cart, customers and store slots, see 3.3 |

## 2. Writing slots

```html
<main>
  <section class="list" data-slot="posts per:12">
    <article class="card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image" alt="" src="..."></a>
      <h3 data-slot="title">Title</h3>
      <div data-slot="excerpt">Excerpt</div>
    </article>
  </section>
  <nav data-slot="pagination"><a href="#">1</a></nav>
</main>
```

Rules (both targets):

1. An element without `data-slot` is output as written (WordPress: a Custom HTML block; Shopify: the markup itself).
2. An element that has slots inside keeps its tag, class and attributes.
3. An element with `data-slot` is replaced by what the slot prints; the static content inside (sample text, images, links) is dropped. A few slots read their own text as a label (`add-to-cart`, `remove`, `customer-link`, and `permalink` without content).
4. Loops (`posts`, `comments`, `products`, `cart-items` ...) use only the **first** repeated item (`post`, `comment`, `product`, `cart-item` ...) as the template; the others are ignored.
5. Header and footer: WordPress adds the `header` and `footer` template parts to each template; in Shopify they are section groups of the layout. Either way you write them as `parts-header` and `parts-footer`.
6. Editor marks such as `data-block-id` are removed.

### Syntax

`data-slot="name key:value flag"`. Quote a value with spaces: `more:"Read more"`. Only the first `:` splits, so `format:H:i` and `ratio:16/9` work.

### Errors

An unknown slot, an unknown argument, an invalid value or a slot in the wrong place stops the export with a **red error** that lists every problem and says "Did you mean ...". An argument the target cannot honour but that is harmless (WordPress `comments per`) gives a **yellow warning**.

A slot or argument of the *other* target is an unknown one too:

| Writing | Result |
|---|---|
| `price` (Shopify slot) in a WordPress export | `Unknown slot "price" ... for target "wp"` |
| `comments` (WordPress slot) in a Shopify export | `Unknown slot "comments" ... for target "shopify"` |
| `image ratio:16/9` in a Shopify export | `Slot "image" has no argument "ratio". Allowed: width, lazy` |
| `date format:Y-m-d` in a Shopify export | `Use one of: long, short, numeric` |

So **a Site is exported to one kind of CMS**. If one Site has to serve both, use only the shared slots and the arguments both accept (3.1), and keep the pages that only one target understands out of the other's folder set.

## 3. Slot reference

### 3.1 Shared slots

The same name and meaning in WordPress and Shopify. The arguments differ, because the two systems offer different things; the one column that is empty means the target takes no argument.

| Slot | Shows | WordPress | Shopify |
|---|---|---|---|
| `posts` | A list of posts (WordPress) or articles (Shopify) | `id` `per` `orderBy` `sortOrder` `offset` `type` `sticky` `inherit` `layout` `page` → `query` + `post-template` | `id` `per` (1–50) `blog:<handle>` `page` → `blog.articles` on a blog template, `search.results` on search; `blog:x` makes a fixed list of `blogs['x'].articles` (no pagination) |
| `post` | The repeated item of `posts` (required) | – | – |
| `pagination` | Page links of the list | `for` `type` (numbers / prev-next / both) `arrow` (none / arrow / chevron) | `for` `type` (numbers / prev-next / both) |
| `no-results` | A message when the list is empty | – | – (also the empty cart and the account without orders) |
| `title` | The title of the post, page, product, article ... | `link` | `link` |
| `permalink` | Links what is inside to the item; without content it is a "read more" | – | – |
| `image` | The featured image | `ratio` `size` `fit` `link` | `width` `lazy` |
| `excerpt` | A short text | `length` `more` | `length` `more` |
| `content` | The full text | – | – |
| `date` | The date | `format` (PHP, `Y-m-d`) `type` (published / modified) `link` | `format` (`long` `short` `numeric`) |
| `author` | The author | `avatar` `size` `bio` `byline` `link` | – |
| `terms` | Categories and tags | `taxonomy` `separator` `prefix` `suffix` `type` | `separator` (the tags of an article) |
| `site-title` | The name of the site or store | `link` | `link` |
| `nav` | A menu | `overlay` (never / mobile / always) | `menu:<handle>` (default `main-menu`) |
| `search-form` | The search form | `label` `button` `placeholder` | – (the first `<input>` you write is kept and named `q`) |
| `part` | A reusable piece | `name:<part>` → a template part | `name:<snippet>` → a snippet (`pages/snippets-<name>/`) |

Details that only apply to WordPress:

**`inherit`:** defaults to `true` on archive-like templates (the main query follows the category / search) and `false` elsewhere. With `inherit:true`, `per` is applied to the main query by the theme (`pre_get_posts`).

**Pagination and `posts`:** put a separate `data-slot="pagination"` anywhere (it binds to its enclosing loop, else the closest previous `posts`, or `for:<id>`); the compiler wraps the sibling range of both in one query block, so the layout of the `posts` element is untouched. Or use `posts page:numbers` as a shorthand. If both exist, the standalone pagination wins (warning).

Details that only apply to Shopify: the same applies to `pagination`: it must sit next to a paginated list (not `blog:x` / `collection:x`); the compiler puts `{% paginate %}` around both. `per` is 1–50.

### 3.2 WordPress only

| Slot | Arguments | Block |
|---|---|---|
| `archive` `single` `page` | – | keeps the element (main region marker) |
| `archive-title` | `type` `prefix` | `query-title` |
| `term-description` | – | `term-description` |
| `author-name` `author-bio` `avatar` | `link` `size` | `post-author-name`, `post-author-biography`, `avatar` |
| `comments-count` `comments-link` | – | `post-comments-count`, `post-comments-link` |
| `prev-post` `next-post` | text inside = label; child `prev-post-title` / `next-post-title` shows the title | `post-navigation-link` |
| `comments` `comment` `comments-title` | `page`; `per` `order` `asc` `desc` are Settings > Discussion (warning) | `comments`, `comment-template`, `comments-title` |
| `comment-content` `comment-reply` `comment-edit` | only in a comment | matching blocks |
| `comment-form` | – | default WordPress form; moved out of the comment item (warning) |
| `site-tagline` `site-logo` | `width` `link` (logo) | `site-tagline`, `site-logo` |

### 3.3 Shopify only

**Product page**

| Slot | Arguments | Liquid |
|---|---|---|
| `price` | `from` (list: "From" when the price varies) | price of the selected variant on a product page, `product.price` in a list, `line.final_price` in the cart |
| `compare-price` | – | the price before the discount; shown when on sale |
| `badge` | `type: sale / sold-out` | text inside is the label |
| `vendor` `sku` | – | `product.vendor`, the SKU of the selected variant |
| `availability` | `in` `out` (`-` is a space: `Sold-out`) | stock text of the selected variant |
| `gallery` | `width` | every image of the product |
| `product-form` | its class, id, `data-*` are kept | the element becomes Shopify's `{% form 'product' %}`; the other product slots go inside |
| `variant-picker` | `price` (show the price in each option) | a `<select name="id">` with all variants; a small script updates price, availability and the address |
| `quantity` | – | quantity to add (product), or `updates[]` of a cart line |
| `add-to-cart` | `soldout` (text when sold out) | submit button; disabled when sold out; text inside is the label |
| `buy-buttons` | – | dynamic checkout buttons (inside `product-form`) |

**Lists**

| Slot | Arguments | Liquid |
|---|---|---|
| `products` + `product` | `per` (1–50) `id` `page` `collection:<handle>` | `collection.products` (paginated) on a collection template; `collection:x` is a fixed list of `collections['x'].products` |
| `collections` + `collection` | `per` `id` `page` | `collections` of the list-collections template (paginated) |
| `filters` | `apply` (button text) | storefront filters of a collection or search (Search & Discovery app), as a form; nothing when none are set |
| `sort-by` | – | a `select` of `sort_options`; the active filters are kept |
| `product-count` | – | `collection.products_count`, `search.results_count` |

**Cart**

| Slot | Arguments | Liquid |
|---|---|---|
| `cart-form` | – | the cart's `<form>`; shown only when the cart has items |
| `cart-items` + `cart-item` | – | `cart.items` (all lines) |
| `variant-title` | – | "Large / Blue"; nothing for a product without options |
| `line-total` `remove` | – | price × quantity of the line, the remove link |
| `cart-note` `cart-total` | – | the order note field, `cart.total_price` |
| `update-cart` `checkout-button` | – | the two submit buttons (`name="update"`, `name="checkout"`) |

**Customer account** (classic customer accounts)

| Slot | Arguments | Liquid |
|---|---|---|
| `customer-form` | `type` (login, register, recover, reset, activate, guest, storefront) | Shopify's form (`customer_login`, `create_customer`, ..., `storefront_password` for the password page) |
| `customer-field` | `name` (email, password, new-password, password-confirmation, first-name, last-name, recover-email, storefront-password) | an `<input>` with the name Shopify expects |
| `form-errors` `form-success` | – | the errors of the form; a message after it was accepted |
| `customer-link` | `type` (login, register, account, addresses) | a link to the page of the account |
| `logout-link` `customer-email` | – | the log-out link, the email of the customer |
| `orders` + `order` | `per` `id` `page` | `customer.orders` (paginated) |
| `order-items` + `order-item` | – | `order.line_items` |
| `order-total` `order-subtotal` `order-shipping` `order-status` | – | amounts and status of an order |
| `order-address` | `type` (shipping / billing) | the formatted address |

Inside a list or an order, `title`, `permalink`, `image` and `date` read the item (order number, cart line product ...).

**Site**

| Slot | Arguments | Liquid |
|---|---|---|
| `logo` | `width` | the logo of the theme settings (the export adds the setting), else the shop name |
| `cart-link` `cart-count` | `hideEmpty` | link to the cart; number of items |
| `account-link` | `account` (text for customers; `-` is a space) | "Log in" (the text you write) for visitors, "Account" for customers |
| `store-link` | `type` (home, products, collections, cart, search) | a link built from the store's routes, so a language prefix is kept |
| `localization` | `type` (country / language / both) | the country and language selector (only when the store has more than one) |
| `search-suggest` | `limit` | product suggestions while typing (Predictive Search API), inside the search form |
| `password-message` | – | the message of the password page |

## 4. Notes

- **Conflicts with shadcn/ui and similar:** these libraries also write `data-slot="card"` and so on. An unknown slot is an error, so on such pages set `$slotAttribute` in the map file of the target (`wp-theme-map.config.json`, `shopify-theme-map.config.json`) to another attribute name, for example `data-mkl-slot`.
- A slot used on a template that cannot give it is an error with the list of what is allowed.

## 5. Add a slot or a target

1. Write one function. A slot both targets have keeps the **same name and meaning** and goes next to the others in the target: `targets/wp/slots.ts` (`wpSlots`), or `targets/shopify/slots/` (the vocabulary shared with other targets). A slot only one target needs goes to `targets/shopify/slots-specific/`. Declare the arguments in `spec.args`, they are type-checked.
2. Add it to the tables above and, if it belongs to a page, to the examples of the target.
3. Add a test: `tests/semantic-html/compile-wp.test.ts`, `compile-shopify.test.ts` or `compile-shopify-store.test.ts`.

A new target (another CMS): copy `targets/shopify/` as `targets/<id>/`, replace `routes.json`, the slots and the hooks in `index.ts` (`wrapStatic` / `structural` / `wrapLoop` / `partReference`), and export it from `core/engines/semantic-html/index.ts`. An exporter plugin in `plugins/` collects the pages and writes the files.
