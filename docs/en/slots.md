# \[Additional Notes\] Semantic slots: export pages as WordPress templates

Makelier can compile the server-rendered HTML of `pages/`, marked with `data-slot`, into the **templates/** and **parts/** of a WordPress block theme: single posts, archives, search, 404, header and footer.

- The compiler lives in `core/engines/semantic-html/` and is not WordPress-only. The WordPress slot functions are in `targets/wp/`; a Shopify export adds `targets/shopify/` (its own `slots.ts` and `routes.json`).
- The command is unchanged: `npm run mkl -- export:wp-theme <site>`.
- Pages without `data-slot` behave exactly as before (Customizer pages).

## 1. Page folder → WordPress template (route table)

Default table: `core/engines/semantic-html/targets/wp/routes.json`.

### Common templates

| Folder | Output | Used for |
|---|---|---|
| `default` | `templates/index.html` | Final fallback of every template; can serve as a posts-list home page |
| `front-page` | `templates/front-page.html` | The site home page, highest priority. Without `data-slot` it stays an editable static front page |
| `blog` | `templates/home.html` | Posts home (the Posts page in Settings > Reading) |
| `page` | `templates/page.html` | Generic template of every page |
| `page-{slug}` | `templates/page-{slug}.html` | Template of one particular page, e.g. `page-about` |
| `single` | `templates/single.html` | A single post |
| `archive` | `templates/archive.html` | Post archive; also used for category, tag, author and date when they have no template |
| `category` | `templates/category.html` | Category archive |
| `tag` | `templates/tag.html` | Tag archive |
| `author` | `templates/author.html` | Author archive |
| `search` | `templates/search.html` | Search results |
| `404` | `templates/404.html` | Page not found |
| `parts-{slug}` | `parts/{slug}.html` | Shared parts, e.g. `parts-header`, `parts-footer`; templates include header and footer automatically |

### Rarely needed templates

Most sites do not need these. Without them WordPress falls back to the common templates above.

| Folder | Output | Used for |
|---|---|---|
| `single-{slug}` | `templates/single-{slug}.html` | A single item of a custom post type (e.g. `product`) |
| `archive-{slug}` | `templates/archive-{slug}.html` | Archive of a custom post type |
| `category-{slug}` / `tag-{slug}` / `author-{slug}` | same name `.html` | One particular category / tag / author |
| `singular` | `templates/singular.html` | Shared fallback of posts and pages; unused while `single` / `page` exist |
| `taxonomy` / `taxonomy-{slug}` | same name `.html` | Archive of a custom taxonomy (e.g. "Product category") |
| `date` | `templates/date.html` | Year / month / day archives; falls back to `archive` |
| `attachment` | `templates/attachment.html` | The page of a media file. There are no attachment-specific slots yet; use `title`, `content`, `image` |
| `privacy-policy` | `templates/privacy-policy.html` | The page chosen in Settings > Privacy; wins over `page` |

For the full hierarchy see the WordPress documentation: [Template Hierarchy](https://developer.wordpress.org/themes/basics/template-hierarchy/).

Fixed names win; then `{slug}` keys, longest prefix first.

**No match:** the old rule applies: `pages/terms/` → `templates/page-terms.html`.

### Customizer or compiler?

The route only decides the **file name**. The content decides how the page is made:

| Page | Result |
|---|---|
| Target is `page-*` / `front-page`, **no** `data-slot` | As before: a WordPress page edited in the Customizer |
| Target is `page-*` / `front-page`, **with** `data-slot` | Compiled to a template (slots are dynamic, not editable in the Customizer) |
| Anything else (`single`, `archive`, `404`, `parts-*`, `default`, ...) | Always compiled; parts without slots are kept as they are |

### Custom map: `wp-theme-map.config.json`

In the Site root, next to `site.json`. It is **merged** over the defaults: the same key replaces the default, `null` removes it.

```json
{
  "static-{slug}": { "template": "templates/page-{slug}.html" },
  "tag": null,
  "$autoParts": true
}
```

- `{slug}` only in keys ending in `-{slug}`; `template` must be `templates/*.html` or `parts/*.html`.
- `$` keys are settings: `$autoParts` (add header/footer parts, default `true`), `$enabled: false` (engine off), `$slotAttribute` (attribute name, default `data-slot`).
- Two folders that map to the same file are an error.

## 2. Writing slots

See the examples in section 5. Rules:

1. Elements without slots are kept (as Custom HTML blocks).
2. An element that contains slots keeps its tag and classes (`div/section/article/main/header/footer/aside` become Group blocks; `ul/nav/form` ... are written as raw tags around the blocks).
3. An element with `data-slot` is replaced by its block; the sample content inside is dropped.
4. In loops (`posts`, `comments`) only the **first** `post` / `comment` is the template.
5. Templates get `header` and `footer` template parts automatically, unless the page uses `data-slot="part name:..."`.

Syntax: `data-slot="name key:value flag"`; quote values with spaces (`more:"Read more"`).

Unknown slots or arguments, invalid values and misplaced slots stop the export with a **red** error that lists every problem (with "Did you mean ...?"). Arguments the target can not honour (e.g. `comments per` on WordPress) only give a **yellow** warning.

## 3. WordPress slots

| Slot | Arguments | Block |
|---|---|---|
| `archive` `single` `page` | – | keeps the element (main region marker) |
| `part` | `name` | `template-part` |
| `posts` | `id` `per` `orderBy` `sortOrder` `offset` `type` `sticky` `inherit` `layout`(list / grid-N) `page`(none/numbers/prev-next/both) | `query` + `post-template` |
| `post` | – | the repeated item of `posts` (required) |
| `pagination` | `for` `type`(numbers/prev-next/both) `arrow` | `query-pagination` (`comments-pagination` inside `comments`) |
| `no-results` | – | `query-no-results` |
| `archive-title` `term-description` | `type` `prefix` | `query-title`, `term-description` |
| `title` | `link` | `post-title` (level from `h1`–`h6`) |
| `permalink` | – | links a wrapped `title` / `image`; otherwise `read-more` |
| `excerpt` `content` | `length` `more` | `post-excerpt`, `post-content` |
| `image` | `ratio` `size` `fit` `link` | `post-featured-image` |
| `date` | `format` `type` `link` | `post-date` (`comment-date` in comments) |
| `author` | `avatar` `size` `bio` `byline` `link` | `post-author` (`comment-author-name` in comments) |
| `author-name` `author-bio` `avatar` | `link` `size` | matching blocks |
| `terms` | `taxonomy` `separator` `prefix` `suffix` | `post-terms` |
| `comments-count` `comments-link` | – | matching blocks |
| `prev-post` `next-post` | text inside = label; child `prev-post-title` / `next-post-title` shows the title | `post-navigation-link` |
| `comments` `comment` `comments-title` | `page`; `per` `order` `asc` `desc` are Settings > Discussion (warning) | `comments`, `comment-template`, `comments-title` |
| `comment-content` `comment-reply` `comment-edit` | only in a comment | matching blocks |
| `comment-form` | – | default WordPress form; moved out of the comment item (warning) |
| `site-title` `site-tagline` `site-logo` `nav` `search-form` | see `slots.ts` | matching blocks |

**`inherit`:** defaults to `true` on archive-like templates (the main query follows the category / search) and `false` elsewhere. With `inherit:true`, `per` is applied to the main query by the theme (`pre_get_posts`).

**Pagination and `posts`:** put a separate `data-slot="pagination"` anywhere (it binds to its enclosing loop, else the closest previous `posts`, or `for:<id>`); the compiler wraps the sibling range of both in one query block, so the layout of the `posts` element is untouched. Or use `posts page:numbers` as a shorthand. If both exist, the standalone pagination wins (warning).

## 4. Notes

- **shadcn/ui and similar libraries** also output `data-slot`. Unknown slots are errors, so set `$slotAttribute` (e.g. `data-mkl-slot`) in the map file for such sites.
- `post-template` prints its own `ul > li`; a `ul`/`ol` that only wraps the item is merged into it.
- A template page's CSS/JS (and those of every `parts-*`) are loaded when that template is used.

## 5. Examples (copy and paste)

Standard markup for the pages WordPress sites use most. Each example is one `pages/<folder>/`: copy it, then change the classes and add your own styles.

How to use them:

- The examples are plain HTML with generic semantic classes (`site-header`, `post-card`, ...). **They do not use Tailwind.** Keep the classes and write the CSS in `style.css`, or replace them with your own.
- Inside `index.tsx`, write `className` instead of `class` and close every tag (`<img ... />`).
- Sample text, images and links inside a `data-slot` element are dropped at export; they only give the static preview its layout. One `post` / `comment` is enough, extra ones are ignored.
- Put the header and footer in `parts-header` and `parts-footer`; every template includes them automatically, so the examples below do not repeat them.
- The menu items inside `nav` are placeholders. The real menu is managed in WordPress under Appearance > Menus.
- If an argument value contains spaces or quotes, wrap the attribute in single quotes: `data-slot='terms separator:", "'`.
- Every slot and argument comes from the list in section 3. A typo stops the export with a red error and a "Did you mean ..." hint.

Overview:

| Example | Folder | Main slots |
|---|---|---|
| 5.1 Header | `parts-header` | `site-logo` `site-title` `nav` `search-form` |
| 5.2 Footer | `parts-footer` | `site-title` `site-tagline` `nav` |
| 5.3 Posts home | `blog` (also usable as `default`) | `posts` `post` `pagination` |
| 5.4 Single post | `single` | `title` `terms` `author` `content` `prev-post` `comments` |
| 5.5 Page | `page` | `title` `image` `content` |
| 5.6 Archive | `archive` | `archive-title` `term-description` `posts` |
| 5.7 Search results | `search` | `search-form` `archive-title` `no-results` |
| 5.8 404 | `404` | `search-form` (the rest is static) |
| 5.9 Author | `author` | `author-name` `avatar` `author-bio` `posts` |
| 5.10 Home with latest posts | `front-page` | `posts per:3` |

### 5.1 Header `parts-header`

```html
<header class="site-header">
  <div class="site-header__inner">
    <div class="site-header__brand">
      <div data-slot="site-logo width:48"></div>
      <p class="site-header__title" data-slot="site-title">My Site</p>
    </div>

    <nav class="site-header__nav" data-slot="nav overlay:mobile">
      <ul>
        <li><a href="#">Home</a></li>
        <li><a href="#">Blog</a></li>
        <li><a href="#">About</a></li>
      </ul>
    </nav>

    <div class="site-header__search" data-slot='search-form placeholder:"Search posts…"'>
      <input type="search" placeholder="Search posts…">
    </div>
  </div>
</header>
```

### 5.2 Footer `parts-footer`

```html
<footer class="site-footer">
  <div class="site-footer__inner">
    <div class="site-footer__about">
      <p class="site-footer__title" data-slot="site-title">My Site</p>
      <p class="site-footer__tagline" data-slot="site-tagline">Site tagline</p>
    </div>

    <nav class="site-footer__nav" data-slot="nav overlay:never">
      <ul>
        <li><a href="#">Privacy Policy</a></li>
        <li><a href="#">Contact</a></li>
      </ul>
    </nav>

    <p class="site-footer__copy">© 2026 My Site</p>
  </div>
</footer>
```

### 5.3 Posts home `blog`

The Posts page from Settings > Reading. The same markup also works in `default`, the final fallback template.

```html
<main class="blog" data-slot="archive">
  <header class="blog__header">
    <h1>Blog</h1>
    <p>Latest posts</p>
  </header>

  <section class="post-grid" data-slot="posts per:9 layout:grid-3">
    <article class="post-card" data-slot="post">
      <a class="post-card__media" data-slot="permalink">
        <img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg">
      </a>
      <div class="post-card__body">
        <div class="post-card__meta">
          <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
          <span class="post-card__terms" data-slot='terms taxonomy:category separator:", "'>Category</span>
        </div>
        <a data-slot="permalink"><h2 class="post-card__title" data-slot="title">Post title</h2></a>
        <div class="post-card__excerpt" data-slot="excerpt length:30">Post excerpt</div>
        <a class="post-card__more" data-slot="permalink">Read more</a>
      </div>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li><li>2</li></ul>
  </nav>
</main>
```

### 5.4 Single post `single`

```html
<main class="single" data-slot="single">
  <article class="article">
    <header class="article__header">
      <div class="article__terms" data-slot='terms taxonomy:category separator:" / "'>Category</div>
      <h1 class="article__title" data-slot="title">Post title</h1>
      <div class="article__meta">
        <span class="article__author" data-slot="author avatar:true size:32">Author</span>
        <span class="article__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <span class="article__comments" data-slot="comments-count">0</span>
      </div>
    </header>

    <div class="article__cover" data-slot="image ratio:16/9 fit:cover">
      <img alt="" src="cover.jpg">
    </div>

    <div class="article__content" data-slot="content">
      <p>Post content</p>
    </div>

    <footer class="article__footer">
      <div class="article__tags" data-slot='terms taxonomy:tag prefix:"Tags: " separator:", "'>Tags</div>
    </footer>
  </article>

  <nav class="post-nav">
    <div class="post-nav__prev" data-slot="prev-post">Previous <span data-slot="prev-post-title">Previous title</span></div>
    <div class="post-nav__next" data-slot="next-post">Next <span data-slot="next-post-title">Next title</span></div>
  </nav>

  <section class="comments" data-slot="comments">
    <h2 class="comments__title" data-slot="comments-title">Comments</h2>

    <ol class="comment-list">
      <li class="comment" data-slot="comment">
        <div class="comment__author" data-slot="author avatar:true size:40">Commenter</div>
        <span class="comment__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <div class="comment__content" data-slot="comment-content">Comment text</div>
        <a class="comment__reply" data-slot="comment-reply">Reply</a>
        <a class="comment__edit" data-slot="comment-edit">Edit</a>
      </li>
    </ol>

    <div class="comments__pagination" data-slot="pagination type:prev-next"></div>
  </section>

  <div class="comment-form" data-slot="comment-form"></div>
</main>
```

Notes: `comment-form` goes after `comments`, outside the comment item. The text inside `prev-post` / `next-post` is the link label; add `prev-post-title` / `next-post-title` inside to show the post title.

### 5.5 Page `page`

The generic template of every page. To give one page its own layout, copy this to `page-{slug}` (for example `page-about`).

```html
<main class="page" data-slot="page">
  <article class="page-article">
    <header class="page-article__header">
      <h1 class="page-article__title" data-slot="title">Page title</h1>
    </header>

    <div class="page-article__cover" data-slot="image ratio:21/9 fit:cover">
      <img alt="" src="cover.jpg">
    </div>

    <div class="page-article__content" data-slot="content">
      <p>Page content</p>
    </div>
  </article>
</main>
```

### 5.6 Archive `archive`

Used for category, tag and date archives that have no template of their own, so the title and description adapt through slots.

```html
<main class="archive" data-slot="archive">
  <header class="archive__header">
    <h1 class="archive__title" data-slot="archive-title">Category: News</h1>
    <div class="archive__description" data-slot="term-description">Category description</div>
  </header>

  <section class="post-list" data-slot="posts per:10 layout:list">
    <article class="post-row" data-slot="post">
      <a class="post-row__media" data-slot="permalink">
        <img data-slot="image ratio:4/3 fit:cover" alt="" src="cover.jpg">
      </a>
      <div class="post-row__body">
        <a data-slot="permalink"><h2 class="post-row__title" data-slot="title">Post title</h2></a>
        <span class="post-row__date" data-slot="date format:Y-m-d">2026-01-01</span>
        <div class="post-row__excerpt" data-slot="excerpt length:40">Excerpt</div>
      </div>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:both arrow:chevron">
    <ul><li>1</li></ul>
  </nav>
</main>
```

For a separate layout for categories or tags, copy it to `category`, `tag` (or a specific `category-{slug}`) and edit.

### 5.7 Search results `search`

```html
<main class="search" data-slot="archive">
  <header class="search__header">
    <h1 class="search__title" data-slot='archive-title type:search prefix:"Search results for: "'>Search results for: keyword</h1>
    <div class="search__form" data-slot='search-form placeholder:"Try another keyword"'>
      <input type="search">
    </div>
  </header>

  <section class="post-list" data-slot="posts per:10 layout:list">
    <article class="post-row" data-slot="post">
      <a data-slot="permalink"><h2 class="post-row__title" data-slot="title">Post title</h2></a>
      <div class="post-row__excerpt" data-slot="excerpt length:40">Excerpt</div>
    </article>
  </section>

  <div class="search__empty" data-slot="no-results">
    <p>Nothing found. Try another keyword.</p>
  </div>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li></ul>
  </nav>
</main>
```

`no-results` maps to the `query-no-results` block and only shows when the search finds nothing. By rule 3 the sample text inside is dropped; adjust the "nothing found" wording in the Site Editor after export.

### 5.8 404 `404`

```html
<main class="not-found">
  <div class="not-found__inner">
    <p class="not-found__code">404</p>
    <h1 class="not-found__title">Page not found</h1>
    <p class="not-found__text">The page may have been moved or deleted.</p>

    <div class="not-found__search" data-slot='search-form placeholder:"Search the site"'>
      <input type="search">
    </div>

    <a class="not-found__home" href="/">Back to home</a>
  </div>
</main>
```

Apart from the search box this page is static and kept as it is (wrapped in Custom HTML blocks). Link home with `/`.

### 5.9 Author `author`

```html
<main class="author" data-slot="archive">
  <header class="author__header">
    <div class="author__avatar" data-slot="avatar size:96"></div>
    <h1 class="author__name" data-slot="author-name">Author name</h1>
    <div class="author__bio" data-slot="author-bio">Author bio</div>
  </header>

  <section class="post-grid" data-slot="posts per:9 layout:grid-3">
    <article class="post-card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg"></a>
      <a data-slot="permalink"><h2 class="post-card__title" data-slot="title">Post title</h2></a>
      <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
    </article>
  </section>

  <nav class="pagination" data-slot="pagination type:numbers">
    <ul><li>1</li></ul>
  </nav>
</main>
```

### 5.10 Home with latest posts `front-page`

For a home page that is mostly static with one "latest posts" block. As soon as the page contains `data-slot` it is compiled to a template and is no longer editable in the Customizer (see "Customizer or compiler?" in section 1).

```html
<main class="home">
  <section class="home-hero">
    <h1>Welcome to My Site</h1>
    <p>One sentence about your site.</p>
    <a class="home-hero__cta" href="/blog/">Read the blog</a>
  </section>

  <section class="home-latest">
    <h2 class="home-latest__title">Latest posts</h2>

    <div class="post-grid" data-slot="posts per:3 layout:grid-3 inherit:false">
      <article class="post-card" data-slot="post">
        <a data-slot="permalink"><img data-slot="image ratio:16/9 fit:cover" alt="" src="cover.jpg"></a>
        <a data-slot="permalink"><h3 class="post-card__title" data-slot="title">Post title</h3></a>
        <span class="post-card__date" data-slot="date format:Y-m-d">2026-01-01</span>
      </article>
    </div>
  </section>
</main>
```

`posts` on home-like templates defaults to `inherit:true` (the main query is used and `per` is applied to it through `pre_get_posts`). To show a fixed "latest 3" block on the home page, write `inherit:false` explicitly, as above.

### Common mistakes

| Markup | Problem | Fix |
|---|---|---|
| `posts` without a `post` inside | `post` is the required loop item | Put one `data-slot="post"` inside |
| `comment-form` inside `comment` | It is moved out, with a warning | Put it inside `comments` but outside the item, or after it |
| `comment-content` outside a comment | Wrong position | Only inside `comment` |
| `comments per:10` | Controlled by Settings > Discussion; warning | Remove it and set it in the admin |
| `terms type:text` | WordPress always outputs links; warning | Remove `type` |
| An invented `data-slot="card"` | Unknown slot; the export stops | Use only the slots in section 3 |

## 6. Add a slot or a target

Add one function to `core/engines/semantic-html/targets/wp/slots.ts` (register it in `wpSlots`, declare arguments in `spec.args`), add a row here, and a test in `tests/semantic-html/compile-wp.test.ts`. For another target copy `targets/wp/` to `targets/<id>/` and replace `slots.ts`, `routes.json` and the hooks in `index.ts`.
