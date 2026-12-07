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

## 5. 新增 Slot

1. 在 `core/engines/semantic-html/targets/wp/slots.ts` 里写一个函数并加入 `wpSlots`（函数名就是 slot 名，参数写在 `spec.args` 里，带类型检查）。
2. 在本文档对应表格里补一行。
3. 加一个测试（`tests/semantic-html/compile-wp.test.ts`）。

新增目标（如 Shopify）：复制 `targets/wp/` 为 `targets/shopify/`，替换 `slots.ts`、`routes.json` 和 `index.ts` 里的 `wrapStatic` / `structural` / `wrapLoop` / `partReference`。
