# Site quickref (short version of site-rules.md)

## Find the target site (do this first, with a tool)
1. List the directory: `ls sites` (or your directory-listing tool on `sites/`). Do not guess and do not say "I can't find the site" before listing it.
2. User named a site (e.g. "cool-photo" or "sites/cool-photo") -> use it.
3. Exactly one site in `sites/` -> use it.
4. Several sites, none named -> ask the user, showing the names you listed.

Directory name = `name` in `site.json` = `name` in `package.json` (kebab-case).

## Create a new site: scaffold only
```bash
npm run create:site -- cool-photo --prefix cpo
```
- Never hand-write `site.json`, `package.json` or the folder layout. Do not create `site.html` (see below).
- Then read the generated `site.json` and `src/styles/tailwind.css` before building pages.
- Needs the user's OK only for the name and prefix (ask if they did not give them).

## site.json
Required: `name`, `version`, `lang`, `title`.
Optional: `description`, `author{name,website,email}`, `template`, `paths{src,public,dist}`, `entries{pages,components,styles}`.
```json
{
    "name": "cool-photo",
    "version": "0.0.1",
    "lang": "en",
    "title": "Cool Photo"
}
```
- `prefix` is NOT a site.json field. The Tailwind prefix is set in `src/styles/tailwind.css`: `@import "tailwindcss" prefix(cpo);`
- Page SEO belongs to each page's `manifest.json` (`seo`), not site.json.
- `site.html` is an OPTIONAL, user-owned HTML shell. **Do not create it** and do not add a `template` field unless the user explicitly asks. If `template` points to a missing file, remove the field; do not create the file.

## Scope
Edit only the target site's `src/` and `public/` (plus `site.json`/`site.html`/`package.json` when the task needs it). Other sites are read-only.
