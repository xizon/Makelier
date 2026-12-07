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

See the example in the Chinese version. Rules:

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

## 5. Add a slot or a target

Add one function to `core/engines/semantic-html/targets/wp/slots.ts` (register it in `wpSlots`, declare arguments in `spec.args`), add a row here, and a test in `tests/semantic-html/compile-wp.test.ts`. For another target copy `targets/wp/` to `targets/<id>/` and replace `slots.ts`, `routes.json` and the hooks in `index.ts`.
