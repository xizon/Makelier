# \[附加说明\] Shopify Slot：路由表、默认模板与页面范例

Site 的页面如何变成 Shopify 主题的模板、section 和 snippet：路由表（哪个文件夹对应哪个模板）、导出时会补上的完整默认模板，以及店铺需要的每一种页面的可直接复制的标记。

- Slot 是什么、怎么写，以及全部 slot 和参数的列表：[Slot](slots.md)。
- 导出、用 Shopify CLI 预览，以及主题编辑器设置：[Shopify 主题](shopify-theme.md)。命令是 `npm run mkl -- export:shopify-theme <site>`。
- WordPress 有自己的路由表和范例：[WordPress Slot](slots-wp.md)。

## 1. 页面文件夹 → Shopify 模板（路由表）

`pages/` 里的文件夹名决定页面变成什么。

| `pages/` 文件夹 | 输出 | 用于 |
|---|---|---|
| `index` | `templates/index.json` | 首页 |
| `page`、`page-<名字>` | `templates/page.json`、`templates/page.<名字>.json` | 页面（Online Store > Pages） |
| `product`、`product-<名字>` | `templates/product.json`、`templates/product.<名字>.json` | 商品 |
| `collection`、`collection-<名字>` | `templates/collection.json`、`templates/collection.<名字>.json` | 集合 |
| `list-collections` | `templates/list-collections.json` | 全部集合列表 |
| `cart` | `templates/cart.json` | 购物车 |
| `blog`、`blog-<名字>` | `templates/blog.json`、`templates/blog.<名字>.json` | 博客 |
| `article`、`article-<名字>` | `templates/article.json`、`templates/article.<名字>.json` | 文章 |
| `search`、`404`、`password` | `templates/<名字>.json` | 搜索结果、页面不存在、密码页 |
| `customers-login`、`customers-register`、`customers-account`、`customers-order`、`customers-addresses`、`customers-reset-password`、`customers-activate-account` | `templates/customers/<名字>.json`（`reset_password`、`activate_account` 用下划线） | 客户账户（经典客户账户） |
| `parts-<名字>` | `sections/<名字>.liquid` | `header*`、`announcement*` 放进布局的 header group，`footer*` 放进 footer group |
| `snippets-<名字>` | `snippets/<名字>.liquid` | 用 `data-slot="part name:<名字>"` 引用 |

每个模板都是一个 JSON 文件，指向 `sections/main-<名字>.liquid` 这个 section，里面是你页面的标记。

### 没有路由的文件夹

`pages/pricing` 没有对应的路由，会变成备用页面模板 `templates/page.pricing.json`。名字只能包含字母、数字、`-` 和 `_`。备用模板不能只靠地址访问：在任意页面的地址后加 `?view=pricing`，或者在页面编辑页里选择模板（**Theme template**）。详见 [Shopify 主题](shopify-theme.md#3-打开其他页面)。

### 页头和页脚

它们不属于每个模板：`parts-header` 和 `parts-footer` 是布局（`layout/theme.liquid`）放在每个页面前后的 header 和 footer **section group** 里的 section。模板自己不会再包页头页脚。

### 自定义映射：`shopify-theme-map.config.json`

放在 Site 根目录，和 `site.json` 同级。它会**合并**到上面的表里：同名 key 覆盖默认值，`null` 表示删除。

```json
{
  "shop-{slug}": { "template": "templates/page.{slug}.json" },
  "list-collections": null
}
```

- `{slug}` 只能出现在以 `-{slug}` 结尾的 key 里；`template` 必须是 `templates/…`、`sections/…` 或 `snippets/…`，扩展名 `.json` 或 `.liquid`（`layout/` 是自动生成的）。
- 以 `$` 开头的 key 是设置：`$enabled: false`（关闭引擎）、`$slotAttribute`（属性名，默认 `data-slot`）。
- 两个文件夹映射到同一个文件会报错。

## 2. 默认模板

一个主题需要的页面比开发者设计的多：没有首页、购物车和登录页，店铺就没法用。和 WordPress 导出一样，**导出时会为 Site 里没有的页面补上全部模板**，所以主题始终是完整的。哪怕 Site 只有一个 `pricing` 页面，也会补上：

| 补上的内容 | 模板 |
|---|---|
| 页头和页脚 | `parts-header`、`parts-footer`（header group 和 footer group） |
| 店铺 | `index`、`product`、`collection`、`list-collections`、`cart`、`search`、`404` |
| 内容 | `page`、`blog`、`article` |
| 客户账户 | `customers-login`、`customers-register`、`customers-account`、`customers-order`、`customers-addresses`、`customers-reset-password`、`customers-activate-account` |
| 其他 | `password` 和 `templates/gift_card.liquid` |

- 它们就是第 3 节的标记，用 slot 写成，可以直接阅读和复制。`customers-addresses`（地址列表和新增地址表单）和 `gift_card.liquid` 是纯 Liquid，因为 slot 覆盖不了。
- Site 里有同名文件夹的页面就会替换默认模板：有 `pages/product` 就用它，不用默认商品页，其他同理。Site 里有 `pages/home` 时不再补默认首页（那个页面就是首页，同时仍然是 `page.home`）。
- 默认页会加载你所有页面共有的 CSS 和 JS，再加上 `assets/mkl-defaults.css`：给 `mkl-` 开头的 class 用的中性基础样式，用 CSS 变量控制（`--mkl-accent`、`--mkl-text` 等）。可以替换标记，也可以改样式。没有用到默认页眉页脚时，你自己的页面不会加载 `mkl-defaults.css`。
- 不想要？在 `site.json` 里写 `"shopify": { "defaults": false }`，只会补上主题离不开的 `index` 和 `page`。

导出主题里的 README 会列出补了哪些模板。

## 3. 范例（可直接复制）

每个范例都是 Site 的一个页面（`pages/<文件夹>/`），**内容和你不写这个页面时导出自动补上的默认模板完全一致**。复制一份，改标记和 class（`mkl-` 是默认样式的前缀），保留 slot 即可。

要点：

- 带 `data-slot` 的元素里写的示例文字、图片和链接会被丢弃，由 slot 输出真实内容。少数 slot 会把你写的文字当作标签：`add-to-cart`、`remove`、`update-cart`、`checkout-button`、`account-link`、`logout-link`、`customer-link`、`store-link`。
- 没有 `data-slot` 的元素原样保留，其中的 `{{` 和 `{%` 会按文本输出，不会当作 Liquid 执行。
- 在给不了数据的模板里用某个 slot，导出会中断，并列出允许的用法（“Slot `price` needs a product ...”）。

| # | 页面 | 文件夹 |
|---|---|---|
| 3.1 | 页头 | `parts-header` |
| 3.2 | 页脚 | `parts-footer` |
| 3.3 | 首页 | `index` |
| 3.4 | 商品页 | `product` |
| 3.5 | 集合页 | `collection` |
| 3.6 | 全部集合页 | `list-collections` |
| 3.7 | 购物车页 | `cart` |
| 3.8 | 普通页面 | `page` |
| 3.9 | 博客页 | `blog` |
| 3.10 | 文章页 | `article` |
| 3.11 | 搜索结果页 | `search` |
| 3.12 | 404 页 | `404` |
| 3.13 | 密码页 | `password` |
| 3.14 | 登录页 | `customers-login` |
| 3.15 | 注册页 | `customers-register` |
| 3.16 | 账户页 | `customers-account` |
| 3.17 | 订单页 | `customers-order` |
| 3.18 | 重置密码页 | `customers-reset-password` |
| 3.19 | 激活账户页 | `customers-activate-account` |

### 3.1 页头 `parts-header`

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

`logo` 显示主题设置里的 logo（导出会自动加这个设置），没有就显示店名。`nav` 沿用你写的第一个 `ul` / `li` / `a` 的 class，菜单取自店铺后台对应 handle 的导航（默认 `main-menu`），两级。`search-suggest` 在访客输入时显示商品建议。`localization` 只在店铺面向多个国家或语言时才显示。购物车为空时 `cart-count hideEmpty` 不显示。

### 3.2 页脚 `parts-footer`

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

和页头一样，放在 footer group 里。`nav menu:footer` 读取店铺里 handle 为 `footer` 的菜单。

### 3.3 首页 `index`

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

列出 `all` 集合的商品；换成别的集合用 `collection:<handle>`。写了 `collection:` 就是固定列表，不能加分页。Site 里没有 `index` 但有名为 `home` 的页面时，就用那个页面做首页。

### 3.4 商品页 `product`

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

`product-form` 会把所在元素变成 Shopify 的加购 `<form>`，保留 class 和 id；`variant-picker`、`quantity`、`add-to-cart`、`buy-buttons` 放在里面。价格、划线价、SKU、库存和按钮会随所选变体变化（一个小脚本，页面用到 `variant-picker` 才会加入）。只有一个变体的商品不显示选择器。没有选择器时，表单加入第一个可购买的变体。

### 3.5 集合页 `collection`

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

`products` 会分页（`per` 为 1–50），里面必须有 `product` 项。`filters` 显示在 Search & Discovery 应用里设置的筛选（没有设置就不显示）；`sort-by` 切换排序时会保留已选的筛选。集合为空时显示 `no-results`。

### 3.6 全部集合页 `list-collections`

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

`collections` 循环只能用在这个模板里。

### 3.7 购物车页 `cart`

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

`cart-form` 是购物车的 `<form>`，购物车有商品时才显示；`no-results` 是空购物车。行里的 `quantity` 是 `updates[]` 字段，`update-cart` 和 `checkout-button` 是两个提交按钮。`store-link` 用店铺的路由生成地址，多语言店铺的语言前缀会保留。

### 3.8 普通页面 `page`

```html
<main class="mkl-container mkl-page">
  <h1 data-slot="title">Page title</h1>
  <div class="mkl-prose" data-slot="content"><p>Page content</p></div>
</main>
```

店铺里（Online Store > Pages）所有没有指定备用模板的页面都用它。备用模板是 `page-<名字>` 文件夹，或者任何没有路由的文件夹。

### 3.9 博客页 `blog`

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

在 `blog` 模板里，`posts` 列出这个博客的文章并分页；在其他模板里必须写 `blog:<handle>`。

### 3.10 文章页 `article`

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

`terms` 列出文章的标签，每个标签链接到按它筛选的博客页。暂不支持评论。

### 3.11 搜索结果页 `search`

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

`posts` 列出 `search.results`：商品、文章和页面。`title`、`permalink`、`image`、`excerpt` 读取每个结果各自有的内容。`product-count` 是结果数量。这个模板里也可以用 `filters` 和 `sort-by`。

### 3.12 404 页 `404`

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

### 3.13 密码页 `password`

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

店铺尚未开放时显示的页面（Online Store > Preferences > Password protection）。它用自己的布局，没有页头页脚。`password-message` 是店主写的提示语。

### 3.14 登录页 `customers-login`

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

`customer-form` 生成 Shopify 的表单（`type`：login、register、recover、reset、activate、guest、storefront）；`customer-field` 是名字符合 Shopify 要求的输入框。`form-errors` 显示出错信息，找回密码表单提交成功后显示 `form-success`。只适用于经典客户账户。

### 3.15 注册页 `customers-register`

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

### 3.16 账户页 `customers-account`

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

`title` 是客户姓名。`orders` 会分页，里面必须有 `order` 项；在其中 `title` 是订单号，`permalink` 指向订单页。

### 3.17 订单页 `customers-order`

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

`order-items` 列出订单的商品行（这里的 `quantity` 是纯文本，不是输入框）。`order-address` 可以写 `type:billing`。

### 3.18 重置密码页 `customers-reset-password`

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

重置邮件里链接指向的页面。

### 3.19 激活账户页 `customers-activate-account`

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

邀请邮件里链接指向的页面。

另外两个模板是纯 Liquid：`customers-addresses` 和 `templates/gift_card.liquid`，见 `plugins/shopify-theme/defaults/`。

### 常见错误

| 写法 | 问题 | 正确 |
|---|---|---|
| 首页里写 `posts` 但没有 `blog:` | 首页没有文章列表，导出中断 | 用 `posts blog:<handle>` 显示最新文章，或 `products collection:<handle>` 显示商品 |
| `products` 或 `posts blog:x` 配了 `pagination` | 固定列表没有分页，导出中断 | 去掉 `pagination`，用 `per` 限制数量 |
| `products` 循环里没有 `product` 项 | 重复项是必须的 | 里面写一个 `data-slot="product"`（`post`、`collection`、`cart-item`、`order`、`order-item` 同理） |
| 在 `page` 模板里用 `price` 或 `product-form` | 它们需要商品，导出中断 | 用在 `product` 模板，或 `products` 循环里 |
| 在 `page` 模板里用 `image` | 页面没有图片 | 用在文章、商品、集合，或循环里 |
| 在 `cart` 以外的地方用 `cart-items` | 商品行只存在于购物车模板 | 把这段标记放进 `pages/cart` |
| WordPress 的 slot（`comments`、`site-logo`）或参数（`image ratio:16/9`） | Shopify 不认识，导出中断 | 使用 [Slot 列表](slots.md#3-slot-列表) 里的 slot |
| 手写 `{{ product.title }}` | 会按文本输出 | 用 slot（`title`） |
