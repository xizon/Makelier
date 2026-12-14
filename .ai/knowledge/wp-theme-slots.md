# WordPress theme slots (data-slot)

Read this only when the user wants a **WordPress theme** (`export:wp-theme`) with dynamic templates: single post, archive, category, search, 404, header / footer parts. Routes and page examples: `docs/en/slots-wp.md`; every slot with its arguments: `docs/en/slots.md`.

Copy-ready markup for every common WordPress page (header, footer, blog, single, page, archive, search, 404, author, front-page) is in `docs/en/slots-wp.md`, section 2. Start from those examples instead of writing slot markup from memory.

## Idea

`pages/<folder>/index.tsx` (and the components it uses) renders plain HTML. Elements marked `data-slot="name key:value"` are replaced by WordPress blocks at export. The final server-rendered HTML is what counts, so slots can be written in a page or in a component's `template.tsx`.

## Folder name -> template

| Folder | File |
|---|---|
| `default` | `templates/index.html` |
| `single` `archive` `category` `tag` `author` `search` `404` `date` `blog`(=home) `page` `front-page` | `templates/<name>.html` |
| `page-<slug>`, `single-<slug>`, `archive-<slug>`, `category-<slug>`, `tag-<slug>`, ... | `templates/<same>.html` |
| `parts-<slug>` (e.g. `parts-header`, `parts-footer`) | `parts/<slug>.html` |
| any other folder (`terms`, `privacy`) | `templates/page-<folder>.html` (old rule) |

A `page-*` / unmatched page **without** `data-slot` stays a Customizer-editable page. Custom routes: `sites/<site>/wp-theme-map.config.json` (merged over the defaults).

## Rules

- Write normal, complete HTML with sample content. Put `data-slot` on the element that shows the data; the sample text inside is dropped.
- Loops: mark the repeated item (`data-slot="post"` inside `posts`, `data-slot="comment"` inside `comments`). Only the first item is used; write one or two.
- Keep classes on the elements: tags and classes are preserved around slots.
- Pagination: a separate `data-slot="pagination"` (anywhere) or `posts page:numbers`.
- `comment-form` goes after the comments, not in the comment item.
- Header / footer: put them in `pages/parts-header/`, `pages/parts-footer/`; templates include them automatically.
- Use only slots and arguments from `docs/en/slots.md`. Unknown ones stop the export (red error). Do not invent slots; to add one see "Add a slot" there (that is a change to `core/`: only on request).
- Do not use `data-slot` for other purposes (e.g. shadcn style attributes) in a Site that exports a theme.
