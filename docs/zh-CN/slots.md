# \[附加说明\] 语义化 Slot：把页面导出为 WordPress 模板

Makelier 可以把 `pages/` 里 SSR 渲染后的 HTML，按 `data-slot` 编译成 WordPress 块主题的 **模板（templates/）和模板部件（parts/）**，用来做文章页、归档页、搜索页、404、页头页脚等动态页面。

- 编译器在 `core/engines/semantic-html/`，不是 WordPress 专属。WordPress 的 slot 函数在 `targets/wp/`，以后导出 Shopify 只需新增 `targets/shopify/`（自己的 `slots.ts` 和 `routes.json`）。
- 导出命令不变：`npm run mkl -- export:wp-theme <site>`。
- 不使用 `data-slot` 的页面，行为和以前完全一样（Customizer 可编辑的页面）。

## 1. 页面文件夹 → WordPress 模板（路由表）

默认路由表：`core/engines/semantic-html/targets/wp/routes.json`。`pages/` 的文件夹名按下表匹配：

### 常用模板

| 文件夹 | 生成文件 | 用途 |
|---|---|---|
| `default` | `templates/index.html` | 所有模板的最终兜底；没有更具体的模板时都用它。可当作文章列表首页 |
| `front-page` | `templates/front-page.html` | 网站首页，优先级最高。没有 `data-slot` 时仍是 Customizer 可编辑的静态首页 |
| `blog` | `templates/home.html` | 文章列表首页（“设置 > 阅读”里的文章页） |
| `page` | `templates/page.html` | 所有普通页面的通用模板 |
| `page-{slug}` | `templates/page-{slug}.html` | 某一个页面的专用模板，如 `page-about` |
| `single` | `templates/single.html` | 文章详情页 |
| `archive` | `templates/archive.html` | 文章归档页；分类、标签、作者、日期没有各自模板时也用它 |
| `category` | `templates/category.html` | 分类归档页 |
| `tag` | `templates/tag.html` | 标签归档页 |
| `author` | `templates/author.html` | 作者归档页 |
| `search` | `templates/search.html` | 搜索结果页 |
| `404` | `templates/404.html` | 页面不存在 |
| `parts-{slug}` | `parts/{slug}.html` | 公共部件，如 `parts-header`、`parts-footer`；模板会自动引用页头页脚 |

### 很少需要写的模板

大多数站点不需要这些；没写时 WordPress 会按模板层级退回上面的常用模板。

| 文件夹 | 生成文件 | 用途 |
|---|---|---|
| `single-{slug}` | `templates/single-{slug}.html` | 某个自定义文章类型（如 `product`）的详情页 |
| `archive-{slug}` | `templates/archive-{slug}.html` | 某个自定义文章类型的归档页 |
| `category-{slug}` / `tag-{slug}` / `author-{slug}` | 同名 `.html` | 某一个具体分类 / 标签 / 作者的专用模板 |
| `singular` | `templates/singular.html` | 文章页和普通页面共用的兜底，有 `single` / `page` 时不会用到 |
| `taxonomy` / `taxonomy-{slug}` | 同名 `.html` | 自定义分类法（如“产品分类”）的归档页 |
| `date` | `templates/date.html` | 按年 / 月 / 日浏览的归档页，没写时退回 `archive` |
| `attachment` | `templates/attachment.html` | 媒体库里图片或文件自己的详情页。目前没有专门的附件 slot，只能用 `title`、`content`、`image` 等通用 slot |
| `privacy-policy` | `templates/privacy-policy.html` | “设置 > 隐私”里指定的隐私政策页，优先于 `page` |

更详细的模板层级见 WordPress 官方文档：[Template Hierarchy](https://developer.wordpress.org/themes/basics/template-hierarchy/)。

匹配规则：先匹配固定名称，再匹配带 `{slug}` 的规则（前缀更长的优先）。

### 没有匹配到的文件夹

没有匹配时沿用原来的规则：`pages/terms/` → `templates/page-terms.html`。

### 走 Customizer 还是走编译器？

匹配结果只决定**文件名**；是否走编译器由内容决定：

| 页面 | 处理方式 |
|---|---|
| 目标是 `page-*` 或 `front-page`，且 **没有** `data-slot` | 和以前一样：WordPress 页面，在 Customizer 里编辑 |
| 目标是 `page-*` / `front-page`，且 **有** `data-slot` | 编译为模板（slot 是动态内容，无法在 Customizer 编辑） |
| 其它所有（`single`、`archive`、`404`、`parts-*`、`default`…） | 总是编译为模板；没有 slot 的部分原样保留 |

### 自定义映射：`wp-theme-map.config.json`

放在 Site 根目录（和 `site.json` 同级）。它和默认表**合并**：同名 key 覆盖默认值，`null` 删除默认值。

```json
{
  "static-{slug}": { "template": "templates/page-{slug}.html" },
  "404": { "template": "templates/404.html" },
  "tag": null,
  "$autoParts": true
}
```

- `{slug}` 只能用在以 `-{slug}` 结尾的 key 里；`template` 必须是 `templates/*.html` 或 `parts/*.html`。
- 以 `$` 开头的是设置：`$autoParts`（是否自动加页头页脚，默认 `true`）、`$enabled: false`（整体关闭编译器）、`$slotAttribute`（改属性名，默认 `data-slot`）。
- 两个文件夹映射到同一个文件会报错。

## 2. 写法

```html
<main data-slot="archive">
  <section class="archive-list" data-slot="posts per:12 layout:grid-4">
    <article class="card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image" alt="" src="..."></a>
      <h3 data-slot="title">标题</h3>
      <div data-slot="excerpt">摘要</div>
      <span data-slot="date format:Y-m-d">2026-12-22</span>
    </article>
  </section>
  <div data-slot="pagination type:numbers"><ul><li>1</li></ul></div>
</main>
```

规则：

1. 没有 `data-slot` 的元素原样输出（包成 Custom HTML 块）。
2. 内部有 slot 的元素保留标签和 class（`div/section/article/main/header/footer/aside` 变成 Group 块；`ul/nav/form` 等变成原始标签包住内部的块）。
3. 带 `data-slot` 的元素被对应的块替换，里面的静态内容（示例文字、图片）丢弃。
4. 循环（`posts`、`comments`）只取**第一个** `post` / `comment` 作为模板，其余忽略。
5. 模板默认自动加 `header`、`footer` 两个 template-part；页面里写了 `data-slot="part name:..."` 就不再自动加。
6. `data-block-id` 等编辑器标记会被移除。

### 语法

`data-slot="名称 key:value 标志"`。值含空格要加引号：`more:"阅读全文"`。只按第一个 `:` 拆分，所以 `format:H:i`、`ratio:16/9` 可用。

### 出错

未知 slot、未知参数、非法取值、位置不对，都会在编译期**红色报错**并中断导出，一次列出全部问题，并给出 “Did you mean …” 提示。目标不支持的参数（如 WordPress 的 `comments per`）只给**黄色警告**。

## 3. WordPress Slot 列表

### 区域

| Slot | 说明 |
|---|---|
| `archive` `single` `page` | 模板主区域标记，只保留元素本身 |
| `part name:header` | 引用模板部件 `parts/header.html` |

### 循环与分页

| Slot | 参数 | 对应块 |
|---|---|---|
| `posts` | `id` `per` `orderBy`(date/title/author/modified/comment_count/menu_order/id/rand) `sortOrder`(asc/desc) `offset` `type`(文章类型) `sticky`(include/exclude/only) `inherit`(true/false) `layout`(list / grid-N) `page`(none/numbers/prev-next/both) | `query` + `post-template` |
| `post` | — | `posts` 里重复的那一项（必须） |
| `pagination` | `for`(对应 `posts` 的 id) `type`(numbers/prev-next/both) `arrow`(none/arrow/chevron) | `query-pagination`（在 `comments` 内则为 `comments-pagination`） |
| `no-results` | — | `query-no-results` |
| `archive-title` | `type`(archive/search) `prefix` | `query-title` |
| `term-description` | — | `term-description` |

**`inherit`**：归档、分类、标签、作者、搜索、首页、`default` 等模板里默认 `true`（沿用 WordPress 主查询，所以会跟随当前分类/搜索词）；其它模板默认 `false`。`inherit:true` 时 `per` 不能写进块，主题会通过 `pre_get_posts` 把它应用到主查询（最具体的模板优先）。

**分页怎么和 `posts` 关联**：两种写法，都可以：

- **分开写**（推荐）：放一个 `data-slot="pagination"`，位置随意。它默认关联到包含它的循环，其次是它前面最近的 `posts`，也可以用 `for:` 指定（`posts id:a` + `pagination for:a`）。编译器会把 `posts` 和 `pagination` 所在的同级范围整个包进同一个查询块，所以 `posts` 元素本身的布局（如 grid）不受影响。
- **合并写**：`posts page:numbers`，分页块直接加在文章列表后面。
- 两者同时存在时，以单独的 `pagination` 为准，并给出警告。

### 文章字段

| Slot | 参数 | 对应块 |
|---|---|---|
| `title` | `link` | `post-title`（`h1`–`h6` 决定级别） |
| `permalink` | — | 包住 `title` 或 `image` 时让它带链接；内部没有 slot 时为 `read-more`（文字取元素内的文本） |
| `excerpt` | `length` `more` | `post-excerpt` |
| `content` | — | `post-content` |
| `image` | `ratio`(16/9) `size` `fit`(cover/contain) `link` | `post-featured-image` |
| `date` | `format`(PHP 日期格式) `type`(published/modified) `link` | `post-date`（评论里为 `comment-date`） |
| `author` | `avatar` `size` `bio` `byline` `link` | `post-author`（评论里为 `comment-author-name`，`avatar:true` 时带头像） |
| `author-name` `author-bio` `avatar` | `link` `size` | `post-author-name` / `post-author-biography` / `avatar` |
| `terms` | `taxonomy`(默认 category；`tag` = post_tag) `separator` `prefix` `suffix` | `post-terms`（WordPress 总是输出链接，`type:text` 会警告） |
| `comments-count` `comments-link` | — | `post-comments-count` / `post-comments-link` |
| `prev-post` `next-post` | 元素里的文字作为 label；内部放 `prev-post-title` / `next-post-title` 表示显示标题 | `post-navigation-link` |

### 评论

| Slot | 说明 |
|---|---|
| `comments` | `page`(同上)；`per` `order` `asc` `desc` 在 WordPress 由 设置 > 讨论 控制，写了会警告 |
| `comment` | 重复的那一项；省略时取第一个 `li` |
| `comments-title` | `comments-title` 块 |
| `comment-content` `comment-reply` `comment-edit` | 只能在评论项内 |
| `comment-form` | WordPress 默认评论表单（里面写的 HTML 不使用）。放在评论项里面时会被移到所有评论之后，并给出警告 |

### 站点

`site-title`(`link`)、`site-tagline`、`site-logo`(`width` `link`)、`nav`(`overlay`: never/mobile/always)、`search-form`(`label` `button` `placeholder`)。

## 4. 注意事项

- **和 shadcn/ui 等库的冲突**：这些库也会输出 `data-slot="card"` 之类的属性。编译器遇到未知 slot 会报错，所以这类页面请在映射文件里用 `$slotAttribute` 改成别的属性名（例如 `data-mkl-slot`）。
- 静态部分在模板里是 Custom HTML 块，其中的图片、链接会在渲染时由主题转换为主题 URL / 页面链接。
- `post-template` 由 WordPress 输出 `ul > li`；如果你的列表外层是 `ul`/`ol`，会被合并进去；其它情况请给 `.wp-block-post-template` 清除默认列表样式。
- 模板页面的 CSS / JS 会在对应模板（和所有 `parts-*`）被使用时自动加载。

## 5. 范例（可直接复制）

下面是 WordPress 常用页面的标准写法。每个范例对应一个 `pages/<文件夹>/`，复制后只需要改 class 和样式。

使用说明：

- 范例是纯 HTML，class 是通用的语义名（`site-header`、`post-card` …），**没有使用 Tailwind**。你可以保留这些 class 并在 `style.css` 里写样式，也可以换成自己的 class。
- 放进 `index.tsx` 的 `return (...)` 时，把 `class` 改成 `className`，并保证标签闭合（`<img ... />`）。
- `data-slot` 元素里的示例文字、图片、链接会在导出时丢弃，只用来在静态预览里撑起版式。写 1 个 `post` / `comment` 即可，多写的会被忽略。
- 页头页脚放在 `parts-header`、`parts-footer`，所有模板自动引用，范例里的模板不需要再写它们。
- `nav` 里的菜单项只是示意，实际菜单在 WordPress 后台“外观 > 菜单”里维护。
- 参数值含空格或引号时，`data-slot` 属性改用单引号包住，如 `data-slot='terms separator:", "'`。
- 所有 slot 和参数都来自第 3 节的列表。导出前如果有写错，会得到红色报错和 “Did you mean …” 提示。

范例一览：

| 范例 | 文件夹 | 用到的主要 slot |
|---|---|---|
| 5.1 页头 | `parts-header` | `site-logo` `site-title` `nav` `search-form` |
| 5.2 页脚 | `parts-footer` | `site-title` `site-tagline` `nav` |
| 5.3 文章列表首页 | `blog`（也可用于 `default`） | `posts` `post` `pagination` |
| 5.4 文章详情页 | `single` | `title` `terms` `author` `content` `prev-post` `comments` |
| 5.5 普通页面 | `page` | `title` `image` `content` |
| 5.6 归档页 | `archive` | `archive-title` `term-description` `posts` |
| 5.7 搜索结果页 | `search` | `search-form` `archive-title` `no-results` |
| 5.8 404 页 | `404` | `search-form`（其余为静态内容） |
| 5.9 作者页 | `author` | `author-name` `avatar` `author-bio` `posts` |
| 5.10 带最新文章的首页 | `front-page` | `posts per:3` |

### 5.1 页头 `parts-header`

```html
<header class="site-header">
  <div class="site-header__inner">
    <div class="site-header__brand">
      <div data-slot="site-logo width:48"></div>
      <p class="site-header__title" data-slot="site-title">My Site</p>
    </div>

    <nav class="site-header__nav" data-slot="nav overlay:mobile">
      <ul>
        <li><a href="#">首页</a></li>
        <li><a href="#">博客</a></li>
        <li><a href="#">关于</a></li>
      </ul>
    </nav>

    <div class="site-header__search" data-slot='search-form placeholder:"搜索文章…"'>
      <input type="search" placeholder="搜索文章…">
    </div>
  </div>
</header>
```

### 5.2 页脚 `parts-footer`

```html
<footer class="site-footer">
  <div class="site-footer__inner">
    <div class="site-footer__about">
      <p class="site-footer__title" data-slot="site-title">My Site</p>
      <p class="site-footer__tagline" data-slot="site-tagline">站点简介</p>
    </div>

    <nav class="site-footer__nav" data-slot="nav overlay:never">
      <ul>
        <li><a href="#">隐私政策</a></li>
        <li><a href="#">联系我们</a></li>
      </ul>
    </nav>

    <p class="site-footer__copy">© 2026 My Site</p>
  </div>
</footer>
```

### 5.3 文章列表首页 `blog`

“设置 > 阅读”里的文章页。同一份内容也可以放进 `default` 作为最终兜底模板。

```html
<main class="blog" data-slot="archive">
  <header class="blog__header">
    <h1>博客</h1>
    <p>最新文章</p>
  </header>

  <section class="post-grid" data-slot="posts per:9 layout:grid-3">
    <article class="post-card" data-slot="post">
      <a class="post-card__media" data-slot="permalink">
        <img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg">
      </a>
      <div class="post-card__body">
        <div class="post-card__meta">
          <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
          <span class="post-card__terms" data-slot='terms taxonomy:category separator:", "'>分类</span>
        </div>
        <a data-slot="permalink"><h2 class="post-card__title" data-slot="title">文章标题</h2></a>
        <div class="post-card__excerpt" data-slot="excerpt length:30">文章摘要</div>
        <a class="post-card__more" data-slot="permalink">阅读全文</a>
      </div>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li><li>2</li></ul>
  </nav>
</main>
```

### 5.4 文章详情页 `single`

```html
<main class="single" data-slot="single">
  <article class="article">
    <header class="article__header">
      <div class="article__terms" data-slot='terms taxonomy:category separator:" / "'>分类</div>
      <h1 class="article__title" data-slot="title">文章标题</h1>
      <div class="article__meta">
        <span class="article__author" data-slot="author avatar:true size:32">作者</span>
        <span class="article__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <span class="article__comments" data-slot="comments-count">0</span>
      </div>
    </header>

    <div class="article__cover" data-slot="image ratio:16/9 fit:cover">
      <img alt="" src="cover.jpg">
    </div>

    <div class="article__content" data-slot="content">
      <p>正文内容</p>
    </div>

    <footer class="article__footer">
      <div class="article__tags" data-slot='terms taxonomy:tag prefix:"标签：" separator:", "'>标签</div>
    </footer>
  </article>

  <nav class="post-nav">
    <div class="post-nav__prev" data-slot="prev-post">上一篇 <span data-slot="prev-post-title">上一篇标题</span></div>
    <div class="post-nav__next" data-slot="next-post">下一篇 <span data-slot="next-post-title">下一篇标题</span></div>
  </nav>

  <section class="comments" data-slot="comments">
    <h2 class="comments__title" data-slot="comments-title">评论</h2>

    <ol class="comment-list">
      <li class="comment" data-slot="comment">
        <div class="comment__author" data-slot="author avatar:true size:40">评论者</div>
        <span class="comment__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <div class="comment__content" data-slot="comment-content">评论内容</div>
        <a class="comment__reply" data-slot="comment-reply">回复</a>
        <a class="comment__edit" data-slot="comment-edit">编辑</a>
      </li>
    </ol>

    <div class="comments__pagination" data-slot="pagination type:prev-next"></div>
  </section>

  <div class="comment-form" data-slot="comment-form"></div>
</main>
```

注意：`comment-form` 写在 `comments` 的后面、评论项的外面；`prev-post` / `next-post` 元素里的文字是按钮文字，里面再放 `prev-post-title` / `next-post-title` 才会显示文章标题。

### 5.5 普通页面 `page`

所有普通页面共用的模板。某一个页面要单独的版式，复制成 `page-{slug}`（如 `page-about`）。

```html
<main class="page" data-slot="page">
  <article class="page-article">
    <header class="page-article__header">
      <h1 class="page-article__title" data-slot="title">页面标题</h1>
    </header>

    <div class="page-article__cover" data-slot="image ratio:21/9 fit:cover">
      <img alt="" src="cover.jpg">
    </div>

    <div class="page-article__content" data-slot="content">
      <p>页面内容</p>
    </div>
  </article>
</main>
```

### 5.6 归档页 `archive`

分类、标签、日期没有各自模板时都会用它，所以标题和描述用 slot 自动适配。

```html
<main class="archive" data-slot="archive">
  <header class="archive__header">
    <h1 class="archive__title" data-slot="archive-title">分类：新闻</h1>
    <div class="archive__description" data-slot="term-description">分类说明</div>
  </header>

  <section class="post-list" data-slot="posts per:10 layout:list">
    <article class="post-row" data-slot="post">
      <a class="post-row__media" data-slot="permalink">
        <img data-slot="image ratio:4/3 fit:cover" alt="" src="cover.jpg">
      </a>
      <div class="post-row__body">
        <a data-slot="permalink"><h2 class="post-row__title" data-slot="title">文章标题</h2></a>
        <span class="post-row__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <div class="post-row__excerpt" data-slot="excerpt length:40">摘要</div>
      </div>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:both arrow:chevron">
    <ul><li>1</li></ul>
  </nav>
</main>
```

需要分类页、标签页有独立版式时，把这份复制为 `category`、`tag`（或具体的 `category-{slug}`）再修改即可。

### 5.7 搜索结果页 `search`

```html
<main class="search" data-slot="archive">
  <header class="search__header">
    <h1 class="search__title" data-slot='archive-title type:search prefix:"搜索结果："'>搜索结果：关键词</h1>
    <div class="search__form" data-slot='search-form placeholder:"换个关键词试试"'>
      <input type="search">
    </div>
  </header>

  <section class="post-list" data-slot="posts per:10 layout:list">
    <article class="post-row" data-slot="post">
      <a data-slot="permalink"><h2 class="post-row__title" data-slot="title">文章标题</h2></a>
      <div class="post-row__excerpt" data-slot="excerpt length:40">摘要</div>
    </article>
  </section>

  <div class="search__empty" data-slot="no-results">
    <p>没有找到相关内容，请换个关键词。</p>
  </div>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li></ul>
  </nav>
</main>
```

`no-results` 对应 `query-no-results` 块，仅在搜索没有结果时显示。按规则 3，里面的示例文字会被丢弃，“无结果”的提示文案在导出后可到站点编辑器里调整。

### 5.8 404 页 `404`

```html
<main class="not-found">
  <div class="not-found__inner">
    <p class="not-found__code">404</p>
    <h1 class="not-found__title">页面不存在</h1>
    <p class="not-found__text">你访问的页面可能已被移动或删除。</p>

    <div class="not-found__search" data-slot='search-form placeholder:"搜索站内内容"'>
      <input type="search">
    </div>

    <a class="not-found__home" href="/">返回首页</a>
  </div>
</main>
```

这一页没有动态数据，除了搜索框都是静态内容，会原样保留（包成 Custom HTML 块）；首页链接写 `/` 即可。

### 5.9 作者页 `author`

```html
<main class="author" data-slot="archive">
  <header class="author__header">
    <div class="author__avatar" data-slot="avatar size:96"></div>
    <h1 class="author__name" data-slot="author-name">作者姓名</h1>
    <div class="author__bio" data-slot="author-bio">作者简介</div>
  </header>

  <section class="post-grid" data-slot="posts per:9 layout:grid-3">
    <article class="post-card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg"></a>
      <a data-slot="permalink"><h2 class="post-card__title" data-slot="title">文章标题</h2></a>
      <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li></ul>
  </nav>
</main>
```

### 5.10 带最新文章的首页 `front-page`

首页里只想放一块“最新文章”，其余是静态区块时的写法。注意：只要页面里有 `data-slot`，这个首页就会被编译成模板，不再能在 Customizer 里编辑（见第 1 节“走 Customizer 还是走编译器”）。

```html
<main class="home">
  <section class="home-hero">
    <h1>欢迎来到 My Site</h1>
    <p>一句话介绍你的网站。</p>
    <a class="home-hero__cta" href="/blog/">查看博客</a>
  </section>

  <section class="home-latest">
    <h2 class="home-latest__title">最新文章</h2>

    <div class="post-grid" data-slot="posts per:3 layout:grid-3 inherit:false">
      <article class="post-card" data-slot="post">
        <a data-slot="permalink"><img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg"></a>
        <a data-slot="permalink"><h3 class="post-card__title" data-slot="title">文章标题</h3></a>
        <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
      </article>
    </div>
  </section>
</main>
```

首页类模板的 `posts` 默认 `inherit:true`（沿用主查询，`per` 会通过 `pre_get_posts` 应用到主查询）。要在首页固定显示“最新 3 篇”，请像范例这样显式写 `inherit:false`。

### 常见错误

| 写法 | 问题 | 正确 |
|---|---|---|
| `posts` 里没有 `post` | `post` 是必须的循环项 | 在里面写一个 `data-slot="post"` |
| `comment-form` 写在 `comment` 里 | 会被移走并给出警告 | 放在 `comments` 内、评论项外，或其后 |
| `comment-content` 写在评论项外 | 位置不对，报错 | 只能在 `comment` 里面 |
| `comments per:10` | WordPress 由“设置 > 讨论”控制，给出警告 | 去掉，在后台设置 |
| `terms type:text` | WordPress 总是输出链接，给出警告 | 去掉 `type` |
| 随手写的 `data-slot="card"` | 未知 slot，导出中断 | 只用第 3 节列出的 slot |

## 6. 新增 Slot

1. 在 `core/engines/semantic-html/targets/wp/slots.ts` 里写一个函数并加入 `wpSlots`（函数名就是 slot 名，参数写在 `spec.args` 里，带类型检查）。
2. 在本文档对应表格里补一行。
3. 加一个测试（`tests/semantic-html/compile-wp.test.ts`）。

新增目标（如 Shopify）：复制 `targets/wp/` 为 `targets/shopify/`，替换 `slots.ts`、`routes.json` 和 `index.ts` 里的 `wrapStatic` / `structural` / `wrapLoop` / `partReference`。
