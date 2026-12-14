# \[附加说明\] 语义化 Slot：Slot 列表

Makelier 可以把 `pages/` 里 SSR 渲染后的 HTML，按 `data-slot` 编译成 CMS 主题的模板。带 slot 的页面会变成动态模板（文章、商品、购物车 ……），标记、class 和设计仍然是你自己的。

本页列出**全部 slot**：两个目标共用的、WordPress 专有的、Shopify 专有的。路由表和可直接复制的页面范例，每个目标各有一页。

| 目标 | 命令 | 路由表与页面范例 | 导出指南 |
|---|---|---|---|
| WordPress 块主题 | `npm run mkl -- export:wp-theme <site>` | [WordPress Slot](slots-wp.md) | [WordPress 主题](wp-theme.md) |
| Shopify 主题（Online Store 2.0） | `npm run mkl -- export:shopify-theme <site>` | [Shopify Slot](slots-shopify.md) | [Shopify 主题](shopify-theme.md) |

编译器在 `core/engines/semantic-html/`，不属于某一个 CMS；每个目标有自己的 slot（`targets/wp/`、`targets/shopify/`）和路由表。不使用 `data-slot` 的页面，导出方式和以前一样。

## 1. 哪些 slot 在哪里

| | Slot |
|---|---|
| **共用**（名字和含义相同） | `posts` `post` `pagination` `no-results` `title` `permalink` `image` `excerpt` `content` `date` `author` `terms` `site-title` `nav` `search-form` `part` |
| **仅 WordPress** | `archive` `single` `page` `archive-title` `term-description` `author-name` `author-bio` `avatar` `comments-count` `comments-link` `prev-post` `next-post` `prev-post-title` `next-post-title` `comments` `comment` `comments-title` `comment-content` `comment-reply` `comment-edit` `comment-form` `site-tagline` `site-logo` |
| **仅 Shopify** | 商品、购物车、客户账户和店铺相关的 slot，见 3.3 |

## 2. 写法

```html
<main>
  <section class="list" data-slot="posts per:12">
    <article class="card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image" alt="" src="..."></a>
      <h3 data-slot="title">标题</h3>
      <div data-slot="excerpt">摘要</div>
    </article>
  </section>
  <nav data-slot="pagination"><a href="#">1</a></nav>
</main>
```

规则（两个目标相同）：

1. 没有 `data-slot` 的元素原样输出（WordPress 里是 Custom HTML 块，Shopify 里就是标记本身）。
2. 内部有 slot 的元素保留标签、class 和属性。
3. 带 `data-slot` 的元素被 slot 的输出替换，里面的静态内容（示例文字、图片、链接）丢弃。少数 slot 会把你写的文字当作标签（`add-to-cart`、`remove`、`customer-link`，以及里面没有内容的 `permalink`）。
4. 循环（`posts`、`comments`、`products`、`cart-items` ……）只取**第一个**重复项（`post`、`comment`、`product`、`cart-item` ……）作为模板，其余忽略。
5. 页头页脚：WordPress 会给每个模板自动加 `header`、`footer` 两个 template-part；Shopify 里它们是布局的 section group。无论哪种，你都写成 `parts-header` 和 `parts-footer`。
6. `data-block-id` 等编辑器标记会被移除。

### 语法

`data-slot="名称 key:value 标志"`。值含空格要加引号：`more:"阅读全文"`。只按第一个 `:` 拆分，所以 `format:H:i`、`ratio:16/9` 可用。

### 出错

未知 slot、未知参数、非法取值、位置不对，都会在编译期**红色报错**并中断导出，一次列出全部问题，并给出 “Did you mean …” 提示。目标不支持但无害的参数（如 WordPress 的 `comments per`）只给**黄色警告**。

写了**另一个目标**的 slot 或参数，同样算未知：

| 写法 | 结果 |
|---|---|
| WordPress 导出里写 `price`（Shopify 的 slot） | `Unknown slot "price" ... for target "wp"` |
| Shopify 导出里写 `comments`（WordPress 的 slot） | `Unknown slot "comments" ... for target "shopify"` |
| Shopify 导出里写 `image ratio:16/9` | `Slot "image" has no argument "ratio". Allowed: width, lazy` |
| Shopify 导出里写 `date format:Y-m-d` | `Use one of: long, short, numeric` |

所以**一个 Site 导出成一种 CMS**。如果同一个 Site 要同时服务两边，只用共用 slot 和两边都接受的参数（3.1），并且别让只有一个目标看得懂的页面出现在另一个目标的导出里。

## 3. Slot 列表

### 3.1 共用 slot

WordPress 和 Shopify 里名字和含义相同。参数不同，因为两个系统提供的东西不同；某一列写 “–” 表示这个目标没有参数。

| Slot | 显示什么 | WordPress | Shopify |
|---|---|---|---|
| `posts` | 文章列表（WordPress）或博客文章列表（Shopify） | `id` `per` `orderBy` `sortOrder` `offset` `type` `sticky` `inherit` `layout` `page` → `query` + `post-template` | `id` `per`（1–50）`blog:<handle>` `page` → blog 模板用 `blog.articles`，搜索页用 `search.results`；`blog:x` 是 `blogs['x'].articles` 的固定列表（不分页） |
| `post` | `posts` 里重复的那一项（必须） | – | – |
| `pagination` | 列表的分页链接 | `for` `type`（numbers / prev-next / both）`arrow`（none / arrow / chevron） | `for` `type`（numbers / prev-next / both） |
| `no-results` | 列表为空时的提示 | – | –（也用于空购物车、没有订单的账户页） |
| `title` | 文章、页面、商品 …… 的标题 | `link` | `link` |
| `permalink` | 让里面的内容链接到条目；里面没有内容时是 “阅读全文” | – | – |
| `image` | 特色图片 | `ratio` `size` `fit` `link` | `width` `lazy` |
| `excerpt` | 摘要 | `length` `more` | `length` `more` |
| `content` | 正文 | – | – |
| `date` | 日期 | `format`（PHP 格式，如 `Y-m-d`）`type`（published / modified）`link` | `format`（`long` `short` `numeric`） |
| `author` | 作者 | `avatar` `size` `bio` `byline` `link` | – |
| `terms` | 分类和标签 | `taxonomy` `separator` `prefix` `suffix` `type` | `separator`（文章的标签） |
| `site-title` | 站点或店铺名称 | `link` | `link` |
| `nav` | 菜单 | `overlay`（never / mobile / always） | `menu:<handle>`（默认 `main-menu`） |
| `search-form` | 搜索表单 | `label` `button` `placeholder` | –（你写的第一个 `<input>` 会保留，并改名为 `q`） |
| `part` | 可复用的片段 | `name:<part>` → 模板部件 | `name:<snippet>` → snippet（`pages/snippets-<名字>/`） |

只适用于 WordPress 的说明：

**`inherit`**：归档、分类、标签、作者、搜索、首页、`default` 等模板里默认 `true`（沿用 WordPress 主查询，所以会跟随当前分类/搜索词）；其它模板默认 `false`。`inherit:true` 时 `per` 不能写进块，主题会通过 `pre_get_posts` 把它应用到主查询（最具体的模板优先）。

**分页怎么和 `posts` 关联**：两种写法，都可以：

- **分开写**（推荐）：放一个 `data-slot="pagination"`，位置随意。它默认关联到包含它的循环，其次是它前面最近的 `posts`，也可以用 `for:` 指定（`posts id:a` + `pagination for:a`）。编译器会把 `posts` 和 `pagination` 所在的同级范围整个包进同一个查询块，所以 `posts` 元素本身的布局（如 grid）不受影响。
- **合并写**：`posts page:numbers`，分页块直接加在文章列表后面。
- 两者同时存在时，以单独的 `pagination` 为准，并给出警告。

只适用于 Shopify 的说明：`pagination` 必须和一个会分页的列表放在一起（不能是 `blog:x` / `collection:x` 的固定列表），编译器会在两者外面包上 `{% paginate %}`。`per` 为 1–50。

### 3.2 仅 WordPress

| Slot | 参数 | 对应块 |
|---|---|---|
| `archive` `single` `page` | – | 模板主区域标记，只保留元素本身 |
| `archive-title` | `type`(archive/search) `prefix` | `query-title` |
| `term-description` | – | `term-description` |
| `author-name` `author-bio` `avatar` | `link` `size` | `post-author-name` / `post-author-biography` / `avatar` |
| `comments-count` `comments-link` | – | `post-comments-count` / `post-comments-link` |
| `prev-post` `next-post` | 元素里的文字作为 label；内部放 `prev-post-title` / `next-post-title` 表示显示标题 | `post-navigation-link` |
| `comments` `comment` `comments-title` | `page`；`per` `order` `asc` `desc` 在 WordPress 由 设置 > 讨论 控制，写了会警告 | `comments`、`comment-template`、`comments-title` |
| `comment-content` `comment-reply` `comment-edit` | 只能在评论项内 | 同名块 |
| `comment-form` | – | WordPress 默认评论表单（里面写的 HTML 不使用）。放在评论项里面时会被移到所有评论之后，并给出警告 |
| `site-tagline` `site-logo` | `width` `link`（logo） | `site-tagline`、`site-logo` |

### 3.3 仅 Shopify

**商品页**

| Slot | 参数 | Liquid |
|---|---|---|
| `price` | `from`（列表里价格不同时显示 “From”） | 商品页是所选变体的价格，列表里是 `product.price`，购物车里是 `line.final_price` |
| `compare-price` | – | 折扣前的价格，打折时才显示 |
| `badge` | `type: sale / sold-out` | 里面的文字是标签 |
| `vendor` `sku` | – | `product.vendor`、所选变体的 SKU |
| `availability` | `in` `out`（`-` 表示空格，如 `Sold-out`） | 所选变体的库存文字 |
| `gallery` | `width` | 商品的全部图片 |
| `product-form` | 保留它的 class、id、`data-*` | 该元素变成 Shopify 的 `{% form 'product' %}`，其他商品 slot 放在里面 |
| `variant-picker` | `price`（在每个选项里显示价格） | 包含全部变体的 `<select name="id">`；一个小脚本会更新价格、库存和地址 |
| `quantity` | – | 要加入购物车的数量（商品页），或购物车行的 `updates[]` |
| `add-to-cart` | `soldout`（售罄时的文字） | 提交按钮；售罄时禁用；里面的文字是标签 |
| `buy-buttons` | – | 动态结账按钮（放在 `product-form` 里） |

**列表**

| Slot | 参数 | Liquid |
|---|---|---|
| `products` + `product` | `per`（1–50）`id` `page` `collection:<handle>` | 集合模板里是 `collection.products`（分页）；`collection:x` 是 `collections['x'].products` 的固定列表 |
| `collections` + `collection` | `per` `id` `page` | list-collections 模板的 `collections`（分页） |
| `filters` | `apply`（按钮文字） | 集合或搜索页的店铺筛选（Search & Discovery 应用），生成表单；没有设置就不显示 |
| `sort-by` | – | `sort_options` 的 `select`；会保留已选的筛选 |
| `product-count` | – | `collection.products_count`、`search.results_count` |

**购物车**

| Slot | 参数 | Liquid |
|---|---|---|
| `cart-form` | – | 购物车的 `<form>`；购物车有商品时才显示 |
| `cart-items` + `cart-item` | – | `cart.items`（全部商品行） |
| `variant-title` | – | “Large / Blue”；没有选项的商品不显示 |
| `line-total` `remove` | – | 这一行的小计（单价 × 数量）、移除链接 |
| `cart-note` `cart-total` | – | 订单备注输入框、`cart.total_price` |
| `update-cart` `checkout-button` | – | 两个提交按钮（`name="update"`、`name="checkout"`） |

**客户账户**（经典客户账户）

| Slot | 参数 | Liquid |
|---|---|---|
| `customer-form` | `type`（login、register、recover、reset、activate、guest、storefront） | Shopify 的表单（`customer_login`、`create_customer` ……，密码页是 `storefront_password`） |
| `customer-field` | `name`（email、password、new-password、password-confirmation、first-name、last-name、recover-email、storefront-password） | 名字符合 Shopify 要求的 `<input>` |
| `form-errors` `form-success` | – | 表单的错误信息；表单提交成功后的提示 |
| `customer-link` | `type`（login、register、account、addresses） | 指向账户页面的链接 |
| `logout-link` `customer-email` | – | 退出登录链接、客户的邮箱 |
| `orders` + `order` | `per` `id` `page` | `customer.orders`（分页） |
| `order-items` + `order-item` | – | `order.line_items` |
| `order-total` `order-subtotal` `order-shipping` `order-status` | – | 订单的金额和状态 |
| `order-address` | `type`（shipping / billing） | 格式化后的地址 |

在列表或订单里，`title`、`permalink`、`image`、`date` 读的是当前项（订单号、购物车行的商品 ……）。

**站点**

| Slot | 参数 | Liquid |
|---|---|---|
| `logo` | `width` | 主题设置里的 logo（导出会加这个设置），没有就显示店名 |
| `cart-link` `cart-count` | `hideEmpty` | 购物车链接；商品数量 |
| `account-link` | `account`（客户看到的文字，`-` 表示空格） | 访客显示你写的文字（如 “Log in”），客户显示 “Account” |
| `store-link` | `type`（home、products、collections、cart、search） | 用店铺的路由生成的链接，多语言店铺的语言前缀会保留 |
| `localization` | `type`（country / language / both） | 国家和语言选择器（只在店铺有多个时显示） |
| `search-suggest` | `limit` | 输入时显示商品建议（Predictive Search API），放在搜索表单里 |
| `password-message` | – | 密码页的提示语 |

## 4. 注意事项

- **和 shadcn/ui 等库的冲突**：这些库也会输出 `data-slot="card"` 之类的属性。编译器遇到未知 slot 会报错，所以这类页面请在对应目标的映射文件（`wp-theme-map.config.json`、`shopify-theme-map.config.json`）里用 `$slotAttribute` 改成别的属性名（例如 `data-mkl-slot`）。
- 在给不了数据的模板里用某个 slot，会报错，并列出允许的用法。

## 5. 新增 Slot 或目标

1. 写一个函数。两个目标都有的 slot 要保持**相同的名字和含义**，放在目标里和其他 slot 一起：`targets/wp/slots.ts`（加入 `wpSlots`），或 `targets/shopify/slots/`（与其他目标共用的词汇）。只有一个目标需要的 slot 放进 `targets/shopify/slots-specific/`。参数写在 `spec.args` 里，带类型检查。
2. 在上面的表格里补一行；如果它属于某种页面，也补进对应目标的范例。
3. 加一个测试：`tests/semantic-html/compile-wp.test.ts`、`compile-shopify.test.ts` 或 `compile-shopify-store.test.ts`。

新增目标（其他 CMS）：把 `targets/shopify/` 复制为 `targets/<id>/`，替换 `routes.json`、slot 和 `index.ts` 里的钩子（`wrapStatic` / `structural` / `wrapLoop` / `partReference`），并在 `core/engines/semantic-html/index.ts` 里导出。再在 `plugins/` 里写一个导出插件，收集页面并写出文件。
