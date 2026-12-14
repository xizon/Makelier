# \[Additional Notes\] Shopify slots: routes, default templates and page examples

How the pages of a Site become the templates, sections and snippets of a Shopify theme: the route table (which folder becomes which template), the complete set of default templates the export adds, and copy-ready markup for every page a store needs.

- What a slot is, how to write one and the list of every slot with its arguments: [Slots](slots.md).
- Exporting, previewing with Shopify CLI and the theme editor settings: [Shopify theme](shopify-theme.md). The command is `npm run mkl -- export:shopify-theme <site>`.
- WordPress has its own route table and examples: [WordPress slots](slots-wp.md).

## 1. Page folder → Shopify template (route table)

The folder name in `pages/` decides what the page becomes.

| `pages/` folder | Output | Shown for |
|---|---|---|
| `index` | `templates/index.json` | the home page |
| `page`, `page-<name>` | `templates/page.json`, `templates/page.<name>.json` | pages (Online Store > Pages) |
| `product`, `product-<name>` | `templates/product.json`, `templates/product.<name>.json` | products |
| `collection`, `collection-<name>` | `templates/collection.json`, `templates/collection.<name>.json` | collections |
| `list-collections` | `templates/list-collections.json` | the list of all collections |
| `cart` | `templates/cart.json` | the cart |
| `blog`, `blog-<name>` | `templates/blog.json`, `templates/blog.<name>.json` | blogs |
| `article`, `article-<name>` | `templates/article.json`, `templates/article.<name>.json` | articles |
| `search`, `404`, `password` | `templates/<name>.json` | search results, page not found, the password page |
| `customers-login`, `customers-register`, `customers-account`, `customers-order`, `customers-addresses`, `customers-reset-password`, `customers-activate-account` | `templates/customers/<name>.json` (`reset_password`, `activate_account` with an underscore) | the customer account (classic customer accounts) |
| `parts-<name>` | `sections/<name>.liquid` | `header*` and `announcement*` go to the header group, `footer*` to the footer group of the layout |
| `snippets-<name>` | `snippets/<name>.liquid` | included with `data-slot="part name:<name>"` |

Every template is a JSON file that points to a section, `sections/main-<name>.liquid`, with the markup of your page.

### A folder without a route

`pages/pricing` has no route. It becomes the alternate page template `templates/page.pricing.json`. Names may only have letters, digits, `-` and `_`. Alternate templates are not reached by the address alone: add `?view=pricing` to the address of any page, or choose the template in the page's editor (**Theme template**). See [Shopify theme](shopify-theme.md#3-open-the-other-pages).

### Header and footer

They are not part of each template: `parts-header` and `parts-footer` are sections in the header and footer **section groups** that the layout (`layout/theme.liquid`) puts around every page. A template never wraps itself in them.

### Custom map: `shopify-theme-map.config.json`

In the Site root, next to `site.json`. It is **merged** over the table above: the same key replaces the default, `null` removes it.

```json
{
  "shop-{slug}": { "template": "templates/page.{slug}.json" },
  "list-collections": null
}
```

- `{slug}` only in keys ending in `-{slug}`; `template` must be `templates/…`, `sections/…` or `snippets/…` with `.json` or `.liquid` (`layout/` is generated).
- `$` keys are settings: `$enabled: false` (engine off), `$slotAttribute` (attribute name, default `data-slot`).
- Two folders that map to the same file are an error.

## 2. Default templates

A theme needs more than the pages a developer designed: no home page, cart or login means a store that does not work. Like the WordPress export, **the export adds every template the Site has no page for**, so the theme is always complete. A Site with a single page `pricing` still gets:

| Added | Template |
|---|---|
| Header and footer | `parts-header`, `parts-footer` (header group and footer group) |
| Store | `index`, `product`, `collection`, `list-collections`, `cart`, `search`, `404` |
| Content | `page`, `blog`, `article` |
| Customer account | `customers-login`, `customers-register`, `customers-account`, `customers-order`, `customers-addresses`, `customers-reset-password`, `customers-activate-account` |
| Other | `password` and `templates/gift_card.liquid` |

- They are the markup of section 3, written with slots, so you can read and copy them. `customers-addresses` (a list of addresses and a form to add one) and `gift_card.liquid` are plain Liquid, because slots do not cover them.
- A page of your Site with the same folder replaces the default: `pages/product` is used instead of the default product page, and so on. The default home page is not added when the Site has `pages/home` (that page is the home page, and also stays `page.home`).
- Defaults load the CSS and JS that all your pages share, plus `assets/mkl-defaults.css`: a neutral base style for the `mkl-` classes, with CSS variables (`--mkl-accent`, `--mkl-text`, ...). Replace the markup, or restyle it. Your pages never load `mkl-defaults.css` unless the default header or footer is in use.
- Not wanted? `"shopify": { "defaults": false }` in `site.json` adds only what the theme cannot work without (`index`, `page`).

The README in the exported theme lists which templates were added.

## 3. Examples (copy and paste)

Each example is a page of a Site (`pages/<folder>/`), and **it is exactly the default template** the export adds when you do not write that page. Copy one, change the markup and the classes (`mkl-` is the prefix of the default style), keep the slots.

Rules of thumb:

- The sample text, images and links you write inside an element with `data-slot` are dropped; the slot prints the real value. A few slots use your own text as a label: `add-to-cart`, `remove`, `update-cart`, `checkout-button`, `account-link`, `logout-link`, `customer-link`, `store-link`.
- Elements without `data-slot` stay as written. `{{` and `{%` in them are printed as text, not run as Liquid.
- A slot used on a template that cannot give it stops the export with the list of what is allowed ("Slot `price` needs a product ...").

| # | Page | Folder |
|---|---|---|
| 3.1 | Header | `parts-header` |
| 3.2 | Footer | `parts-footer` |
| 3.3 | Home page | `index` |
| 3.4 | Product page | `product` |
| 3.5 | Collection page | `collection` |
| 3.6 | All collections | `list-collections` |
| 3.7 | Cart page | `cart` |
| 3.8 | Page | `page` |
| 3.9 | Blog | `blog` |
| 3.10 | Article | `article` |
| 3.11 | Search results | `search` |
| 3.12 | Not found | `404` |
| 3.13 | Password page | `password` |
| 3.14 | Log in | `customers-login` |
| 3.15 | Create account | `customers-register` |
| 3.16 | Account | `customers-account` |
| 3.17 | Order | `customers-order` |
| 3.18 | Reset password | `customers-reset-password` |
| 3.19 | Activate account | `customers-activate-account` |

### 3.1 Header `parts-header`

```html
<header class="mkl-header">
  <div class="mkl-header__inner">
    <a class="mkl-header__brand" data-slot="logo width:160">Shop</a>

    <nav class="mkl-header__nav" data-slot="nav menu:main-menu">
      <ul class="mkl-menu">
        <li class="mkl-menu__item"><a class="mkl-menu__link" href="#">Menu item</a></li>
      </ul>
    </nav>

    <form class="mkl-header__search" data-slot="search-form">
      <input type="search" placeholder="Search" aria-label="Search">
      <div class="mkl-suggest" data-slot="search-suggest limit:5"></div>
    </form>

    <div class="mkl-header__tools">
      <div class="mkl-localization" data-slot="localization"></div>
      <a class="mkl-header__link" data-slot="account-link">Log in</a>
      <a class="mkl-header__link" data-slot="cart-link">Cart <span class="mkl-badge" data-slot="cart-count hideEmpty">0</span></a>
    </div>
  </div>
</header>
```

`logo` shows the logo set in the theme settings (the export adds that setting) or the shop name. `nav` copies the classes of your first `ul` / `li` / `a`; the menu is the store's navigation with that handle (`main-menu` by default), two levels. `search-suggest` fills with product suggestions as the visitor types. `localization` only shows when the store sells in more than one country or language. `cart-count hideEmpty` is empty until something is in the cart.

### 3.2 Footer `parts-footer`

```html
<footer class="mkl-footer">
  <div class="mkl-footer__inner">
    <p class="mkl-footer__title" data-slot="site-title">Shop</p>

    <nav class="mkl-footer__nav" data-slot="nav menu:footer">
      <ul class="mkl-menu">
        <li class="mkl-menu__item"><a class="mkl-menu__link" href="#">Footer link</a></li>
      </ul>
    </nav>
  </div>
</footer>
```

A section in the footer group, like the header. `nav menu:footer` reads the store menu with the handle `footer`.

### 3.3 Home page `index`

```html
<main class="mkl-container mkl-home">
  <section class="mkl-hero">
    <h1 class="mkl-hero__title" data-slot="site-title">Shop</h1>
  </section>

  <section>
    <h2 class="mkl-section-title">Featured products</h2>

    <ul class="mkl-grid" data-slot="products collection:all per:8">
      <li class="mkl-card" data-slot="product">
        <a class="mkl-card__link" data-slot="permalink">
          <img class="mkl-card__image" data-slot="image width:600" alt="" src="product.jpg">
          <h3 class="mkl-card__title" data-slot="title">Product title</h3>
        </a>
        <p class="mkl-card__price">
          <span data-slot="price from">$0.00</span>
          <s class="mkl-card__compare" data-slot="compare-price">$0.00</s>
        </p>
      </li>
    </ul>
  </section>
</main>
```

Lists the products of the `all` collection; use `collection:<handle>` for another one. `collection:` makes a fixed list: no pagination. When the Site has no `index` but a page called `home`, that page is the home page.

### 3.4 Product page `product`

```html
<main class="mkl-container mkl-product">
  <div class="mkl-product__media" data-slot="gallery width:900">
    <img class="mkl-product__image" alt="" src="product.jpg">
  </div>

  <div class="mkl-product__info">
    <p class="mkl-muted" data-slot="vendor">Vendor</p>
    <h1 class="mkl-product__title" data-slot="title">Product title</h1>

    <p class="mkl-product__price">
      <span data-slot="price">$0.00</span>
      <s class="mkl-product__compare" data-slot="compare-price">$0.00</s>
      <span class="mkl-badge" data-slot="badge">Sale</span>
    </p>

    <form class="mkl-product__form" data-slot="product-form">
      <select class="mkl-select" data-slot="variant-picker"></select>
      <input class="mkl-input" data-slot="quantity">
      <button class="mkl-button" data-slot="add-to-cart soldout:Sold-out">Add to cart</button>
      <div class="mkl-product__checkout" data-slot="buy-buttons"></div>
    </form>

    <div class="mkl-prose" data-slot="content"><p>Product description</p></div>
  </div>
</main>
```

`product-form` turns its element into Shopify's add-to-cart `<form>`, keeping class and id; put `variant-picker`, `quantity`, `add-to-cart` and `buy-buttons` inside. Price, compare price, SKU, availability and the button follow the chosen variant (a small script, added only when the page uses `variant-picker`). Products with one variant show no picker. Without a picker the form adds the first available variant.

### 3.5 Collection page `collection`

```html
<main class="mkl-container mkl-collection">
  <header class="mkl-collection__header">
    <h1 data-slot="title">Collection</h1>
    <div class="mkl-prose" data-slot="content"></div>
    <p class="mkl-muted"><span data-slot="product-count">0</span> products</p>
  </header>

  <div class="mkl-collection__tools">
    <form class="mkl-filters" data-slot="filters"></form>
    <form class="mkl-sort" data-slot="sort-by"></form>
  </div>

  <ul class="mkl-grid" data-slot="products per:12">
    <li class="mkl-card" data-slot="product">
      <a class="mkl-card__link" data-slot="permalink">
        <img class="mkl-card__image" data-slot="image width:600" alt="" src="product.jpg">
        <h2 class="mkl-card__title" data-slot="title">Product title</h2>
      </a>
      <p class="mkl-card__price">
        <span data-slot="price from">$0.00</span>
        <s class="mkl-card__compare" data-slot="compare-price">$0.00</s>
        <span class="mkl-badge" data-slot="badge type:sold-out">Sold out</span>
      </p>
    </li>
  </ul>

  <nav class="mkl-pagination" data-slot="pagination">
    <a href="#">1</a>
  </nav>

  <p class="mkl-empty" data-slot="no-results">No products found.</p>
</main>
```

`products` is paginated (`per` 1–50) and needs the `product` item inside. `filters` shows the storefront filters set up in the Search & Discovery app (nothing when there are none); `sort-by` reloads the page and keeps the active filters. `no-results` is shown when the collection is empty.

### 3.6 All collections `list-collections`

```html
<main class="mkl-container mkl-collections">
  <h1 data-slot="title">Collections</h1>

  <ul class="mkl-grid" data-slot="collections per:12">
    <li class="mkl-card" data-slot="collection">
      <a class="mkl-card__link" data-slot="permalink">
        <img class="mkl-card__image" data-slot="image width:600" alt="" src="collection.jpg">
        <h2 class="mkl-card__title" data-slot="title">Collection title</h2>
      </a>
    </li>
  </ul>

  <nav class="mkl-pagination" data-slot="pagination">
    <a href="#">1</a>
  </nav>

  <p class="mkl-empty" data-slot="no-results">No collections yet.</p>
</main>
```

The `collections` loop only works on this template.

### 3.7 Cart page `cart`

```html
<main class="mkl-container mkl-cart">
  <h1>Your cart</h1>

  <div class="mkl-empty" data-slot="no-results">
    <p>Your cart is empty.</p>
    <a class="mkl-button" data-slot="store-link type:products">Continue shopping</a>
  </div>

  <form class="mkl-cart__form" data-slot="cart-form">
    <table class="mkl-table">
      <thead>
        <tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th><th></th></tr>
      </thead>
      <tbody data-slot="cart-items">
        <tr data-slot="cart-item">
          <td class="mkl-cart__product">
            <a data-slot="permalink"><img class="mkl-cart__image" data-slot="image width:160" alt="" src="product.jpg"></a>
            <div>
              <a data-slot="permalink"><span data-slot="title">Product title</span></a>
              <small class="mkl-muted" data-slot="variant-title">Variant</small>
            </div>
          </td>
          <td data-slot="price">$0.00</td>
          <td><input class="mkl-input" data-slot="quantity"></td>
          <td data-slot="line-total">$0.00</td>
          <td><a data-slot="remove">Remove</a></td>
        </tr>
      </tbody>
    </table>

    <label class="mkl-field">Order note
      <textarea class="mkl-input" data-slot="cart-note"></textarea>
    </label>

    <p class="mkl-cart__total">Total <strong data-slot="cart-total">$0.00</strong></p>

    <div class="mkl-actions">
      <button class="mkl-button mkl-button--secondary" data-slot="update-cart">Update cart</button>
      <button class="mkl-button" data-slot="checkout-button">Check out</button>
    </div>
  </form>
</main>
```

`cart-form` is the cart's `<form>` and only shows when the cart has items; `no-results` is the empty cart. `quantity` in a line is the `updates[]` field, `update-cart` and `checkout-button` are the two submit buttons. `store-link` builds the address from the store's routes, so a language prefix is kept.

### 3.8 Page `page`

```html
<main class="mkl-container mkl-page">
  <h1 data-slot="title">Page title</h1>
  <div class="mkl-prose" data-slot="content"><p>Page content</p></div>
</main>
```

The template of every page of the store (Online Store > Pages) that has no alternate template. Alternate templates are `page-<name>` folders, or any folder without a route.

### 3.9 Blog `blog`

```html
<main class="mkl-container mkl-blog">
  <h1 data-slot="title">Blog</h1>

  <ul class="mkl-grid" data-slot="posts per:9">
    <li class="mkl-card" data-slot="post">
      <a data-slot="permalink"><img class="mkl-card__image" data-slot="image width:800" alt="" src="cover.jpg"></a>
      <h2 class="mkl-card__title"><a data-slot="permalink"><span data-slot="title">Article title</span></a></h2>
      <p class="mkl-muted"><time data-slot="date">January 1, 2026</time></p>
      <p data-slot="excerpt length:30">Article excerpt</p>
    </li>
  </ul>

  <nav class="mkl-pagination" data-slot="pagination">
    <a href="#">1</a>
  </nav>

  <p class="mkl-empty" data-slot="no-results">No articles yet.</p>
</main>
```

On the `blog` template `posts` lists the articles of the blog, paginated. On any other template it needs `blog:<handle>`.

### 3.10 Article `article`

```html
<main class="mkl-container mkl-article">
  <article>
    <header>
      <h1 data-slot="title">Article title</h1>
      <p class="mkl-muted">
        <span data-slot="author">Author</span> ·
        <time data-slot="date">January 1, 2026</time>
      </p>
    </header>

    <img class="mkl-article__image" data-slot="image width:1400" alt="" src="cover.jpg">

    <div class="mkl-prose" data-slot="content"><p>Article content</p></div>

    <p class="mkl-muted" data-slot="terms">Tags</p>
  </article>
</main>
```

`terms` lists the tags of the article and links each to the blog filtered by it. Comments are not available.

### 3.11 Search results `search`

```html
<main class="mkl-container mkl-search">
  <h1 data-slot="title">Search</h1>

  <form class="mkl-search__form" data-slot="search-form">
    <input class="mkl-input" type="search" placeholder="Search our store" aria-label="Search">
    <button class="mkl-button" type="submit">Search</button>
  </form>

  <p class="mkl-muted"><span data-slot="product-count">0</span> results</p>

  <ul class="mkl-grid" data-slot="posts per:12">
    <li class="mkl-card" data-slot="post">
      <a class="mkl-card__link" data-slot="permalink">
        <img class="mkl-card__image" data-slot="image width:600" alt="" src="result.jpg">
        <h2 class="mkl-card__title" data-slot="title">Result title</h2>
      </a>
      <p data-slot="excerpt length:20">Result excerpt</p>
    </li>
  </ul>

  <nav class="mkl-pagination" data-slot="pagination">
    <a href="#">1</a>
  </nav>

  <p class="mkl-empty" data-slot="no-results">No results found.</p>
</main>
```

`posts` lists `search.results`: products, articles and pages. `title`, `permalink`, `image` and `excerpt` read what each result has. `product-count` is the number of results. `filters` and `sort-by` also work on this template.

### 3.12 Not found `404`

```html
<main class="mkl-container mkl-center">
  <p class="mkl-code">404</p>
  <h1>Page not found</h1>
  <p>The page may have been moved or deleted.</p>

  <form class="mkl-search__form" data-slot="search-form">
    <input class="mkl-input" type="search" placeholder="Search our store" aria-label="Search">
  </form>

  <a class="mkl-button" data-slot="store-link type:home">Back to the store</a>
</main>
```

### 3.13 Password page `password`

```html
<main class="mkl-container mkl-center mkl-narrow">
  <h1 data-slot="site-title">Shop</h1>
  <p data-slot="password-message">This store is not open yet.</p>

  <form class="mkl-form" data-slot="customer-form type:storefront">
    <div class="mkl-error" data-slot="form-errors"></div>
    <label class="mkl-field">Password
      <input class="mkl-input" data-slot="customer-field name:storefront-password">
    </label>
    <button class="mkl-button">Enter</button>
  </form>
</main>
```

The page of a store that is not open yet (Online Store > Preferences > Password protection). It has its own layout without header and footer. `password-message` is the message the owner wrote.

### 3.14 Log in `customers-login`

```html
<main class="mkl-container mkl-narrow">
  <h1>Log in</h1>

  <form class="mkl-form" data-slot="customer-form type:login">
    <div class="mkl-error" data-slot="form-errors"></div>
    <label class="mkl-field">Email
      <input class="mkl-input" data-slot="customer-field name:email">
    </label>
    <label class="mkl-field">Password
      <input class="mkl-input" data-slot="customer-field name:password">
    </label>
    <button class="mkl-button">Log in</button>
  </form>

  <h2 id="recover">Forgot your password?</h2>
  <form class="mkl-form" data-slot="customer-form type:recover">
    <p class="mkl-success" data-slot="form-success">We sent you an email with a link to reset your password.</p>
    <label class="mkl-field">Email
      <input class="mkl-input" data-slot="customer-field name:recover-email">
    </label>
    <button class="mkl-button mkl-button--secondary">Reset password</button>
  </form>

  <p><a data-slot="customer-link type:register">Create account</a></p>
</main>
```

`customer-form` makes Shopify's form (`type`: login, register, recover, reset, activate, guest, storefront); `customer-field` is an input with the name Shopify expects. `form-errors` shows what went wrong, `form-success` appears once the recover form was accepted. For classic customer accounts only.

### 3.15 Create account `customers-register`

```html
<main class="mkl-container mkl-narrow">
  <h1>Create account</h1>

  <form class="mkl-form" data-slot="customer-form type:register">
    <div class="mkl-error" data-slot="form-errors"></div>
    <label class="mkl-field">First name
      <input class="mkl-input" data-slot="customer-field name:first-name">
    </label>
    <label class="mkl-field">Last name
      <input class="mkl-input" data-slot="customer-field name:last-name">
    </label>
    <label class="mkl-field">Email
      <input class="mkl-input" data-slot="customer-field name:email">
    </label>
    <label class="mkl-field">Password
      <input class="mkl-input" data-slot="customer-field name:new-password">
    </label>
    <button class="mkl-button">Create</button>
  </form>

  <p><a data-slot="customer-link type:login">Already have an account? Log in</a></p>
</main>
```

### 3.16 Account `customers-account`

```html
<main class="mkl-container">
  <header class="mkl-account__header">
    <h1>My account</h1>
    <a data-slot="logout-link">Log out</a>
  </header>

  <p>Signed in as <span data-slot="customer-email">name@example.com</span></p>
  <p><a data-slot="customer-link type:addresses">Manage addresses</a></p>

  <h2>Orders</h2>

  <p class="mkl-empty" data-slot="no-results">You have not placed any orders yet.</p>

  <table class="mkl-table">
    <thead>
      <tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr>
    </thead>
    <tbody data-slot="orders per:20">
      <tr data-slot="order">
        <td><a data-slot="permalink"><span data-slot="title">#1001</span></a></td>
        <td data-slot="date">January 1, 2026</td>
        <td data-slot="order-status">Paid · Fulfilled</td>
        <td data-slot="order-total">$0.00</td>
      </tr>
    </tbody>
  </table>

  <nav class="mkl-pagination" data-slot="pagination">
    <a href="#">1</a>
  </nav>
</main>
```

`title` is the name of the customer. `orders` is paginated and needs the `order` item inside; inside it `title` is the order number, `permalink` its page.

### 3.17 Order `customers-order`

```html
<main class="mkl-container">
  <h1>Order <span data-slot="title">#1001</span></h1>
  <p class="mkl-muted"><time data-slot="date">January 1, 2026</time> · <span data-slot="order-status">Paid · Fulfilled</span></p>

  <table class="mkl-table">
    <thead>
      <tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th></tr>
    </thead>
    <tbody data-slot="order-items">
      <tr data-slot="order-item">
        <td><span data-slot="title">Product title</span> <small class="mkl-muted" data-slot="variant-title">Variant</small></td>
        <td data-slot="price">$0.00</td>
        <td data-slot="quantity">1</td>
        <td data-slot="line-total">$0.00</td>
      </tr>
    </tbody>
  </table>

  <dl class="mkl-totals">
    <dt>Subtotal</dt><dd data-slot="order-subtotal">$0.00</dd>
    <dt>Shipping</dt><dd data-slot="order-shipping">$0.00</dd>
    <dt>Total</dt><dd data-slot="order-total">$0.00</dd>
  </dl>

  <h2>Shipping address</h2>
  <div data-slot="order-address">Address</div>

  <h2>Billing address</h2>
  <div data-slot="order-address type:billing">Address</div>

  <p><a data-slot="customer-link type:account">Back to my account</a></p>
</main>
```

`order-items` lists the lines of the order (`quantity` is plain text here, not an input). `order-address` takes `type:billing`.

### 3.18 Reset password `customers-reset-password`

```html
<main class="mkl-container mkl-narrow">
  <h1>Reset your password</h1>

  <form class="mkl-form" data-slot="customer-form type:reset">
    <div class="mkl-error" data-slot="form-errors"></div>
    <label class="mkl-field">New password
      <input class="mkl-input" data-slot="customer-field name:new-password">
    </label>
    <label class="mkl-field">Confirm password
      <input class="mkl-input" data-slot="customer-field name:password-confirmation">
    </label>
    <button class="mkl-button">Save password</button>
  </form>
</main>
```

The page of the link in the reset email.

### 3.19 Activate account `customers-activate-account`

```html
<main class="mkl-container mkl-narrow">
  <h1>Activate your account</h1>

  <form class="mkl-form" data-slot="customer-form type:activate">
    <div class="mkl-error" data-slot="form-errors"></div>
    <label class="mkl-field">Password
      <input class="mkl-input" data-slot="customer-field name:new-password">
    </label>
    <label class="mkl-field">Confirm password
      <input class="mkl-input" data-slot="customer-field name:password-confirmation">
    </label>
    <button class="mkl-button">Activate account</button>
  </form>
</main>
```

The page of the link in the invitation email.

Two more templates are plain Liquid: `customers-addresses` and `templates/gift_card.liquid`. See `plugins/shopify-theme/defaults/`.

### Common mistakes

| Writing | Problem | Instead |
|---|---|---|
| `posts` on the home page without `blog:` | A home page has no article list; the export stops | `posts blog:<handle>` for the latest articles, or `products collection:<handle>` for products |
| `products` or `posts blog:x` with a `pagination` | A fixed list has no pages; the export stops | Remove the `pagination`, use `per` to limit the list |
| A `products` loop without the `product` item | The repeated item is required | Write one `data-slot="product"` inside (same for `post`, `collection`, `cart-item`, `order`, `order-item`) |
| `price` or `product-form` on a `page` template | They need a product; the export stops | Use them on `product`, or inside a `products` loop |
| `image` on a `page` template | A page has no image | Use it on article, product, collection, or inside a loop |
| `cart-items` anywhere but `cart` | The lines only exist on the cart template | Put the markup in `pages/cart` |
| A WordPress slot (`comments`, `site-logo`) or argument (`image ratio:16/9`) | Unknown for Shopify; the export stops | Use the slots of the [reference](slots.md#3-slot-reference) |
| Writing `{{ product.title }}` by hand | It is printed as text | Use the slot (`title`) |
