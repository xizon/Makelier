---
name: Makelier Core Rules
description: Hard rules and mandatory workflow for the Makelier repository (short version for local models).
alwaysApply: true
---

# Makelier — HARD RULES

Makelier is a static-first multi-site system. TSX is a **build-time HTML template language**.
It is NOT React / Next.js / SPA. Never write code from memory of other frameworks.

## Mandatory workflow (do these in order, do not skip)

1. **Site**: FIRST list the `sites/` directory with a tool. User named a site -> use it; exactly one site -> use it; several and none named -> ask, showing the names. Never say you cannot find a site before listing `sites/`. Work only in `sites/<site>/src/`.
2. **Read the quickref BEFORE creating any file** (with your file-reading tool):

| Task | Read |
|---|---|
| Create/modify a page | `.ai/knowledge/quickref-page.md` + `.ai/knowledge/style-digest.md` |
| Create/modify a component | `.ai/knowledge/quickref-component.md` + `.ai/knowledge/style-digest.md` |
| Create a site / edit `site.json` | `.ai/knowledge/quickref-site.md` |
| Find / reuse a component | `.ai/skills/find-component/SKILL.md` (read `component-index.json` only) |
| Build / CLI | `.ai/knowledge/cli.md` |
| WordPress theme templates (`data-slot`: single / archive / 404 / parts) | `.ai/knowledge/wp-theme-slots.md` |
| Create a whole demo site (static or WordPress theme) in one pass | `.ai/skills/scaffold-site-demo/SKILL.md` + `.ai/knowledge/site-blueprints.md` |

   Read the long files (`page-rules.md`, `component-rules.md`, `style-rules.md`) only if the quickref does not answer your question.
3. Read `sites/<site>/src/styles/tailwind.css` to get the Tailwind prefix. Never guess it.
4. **SCAFFOLD FIRST. Never create the directory or files by hand.**
   - site: `npm run create:site -- <name> [--prefix <p>]` (never hand-write `site.json`; it needs `name`, `version`, `lang`, `title`)
   - page: `npm run create:page -- "<Page Name>" --site <site>`
   - component: `npm run create:component -- "<Component Name>" --site <site>`
   - Then ONLY edit the generated files. Do not change the generated structure.
5. Verify: `node tools/ai/check-ai.mjs <site>` → fix every ERROR → `npm run build -- <site>` → `npm run typecheck`.
6. Report only what you really did and really ran. Never claim a build/check passed unless you ran it.

## Layout (exact)

- Page: `sites/<site>/src/pages/<kebab-name>/` → `index.tsx`, `style.css`, `manifest.json` (nothing else; never name a page `index`).
- Component: `sites/<site>/src/components/<kebab-name>/` → `template.tsx`, `controller.ts`, `style.css`, `index.ts`, `manifest.json`, `examples.md`. A component is never just a `controller.ts`.

## FORBIDDEN (always)

- `import { h } from 'tsx-dom'`, `jsx-dom`, React (including `import type ... from 'react'`, `ComponentProps`, `FC`, hooks, `key=`), Preact, any JSX runtime or `h`/`createElement`. Props are typed with a plain `interface`.
- Creating ANY file that the scaffold did not generate. There is no app entry: never create `main.tsx`, `App.tsx`, `index.html`, `mount('#root')` or similar. If you think another file is needed, ask the user.
- Tailwind utilities without the Site prefix (`grid`, `gap-4`). Always `<prefix>:grid`, `<prefix>:md:gap-4`.
- Exporting a component under another name: a template exports exactly `Template`.
- Any mount/registration code: `registerComponent`, `data-component`, calling `mount()` yourself. Mounting is automatic.
- Browser APIs (`window`, `document`, ...) in `template.tsx` or a page `index.tsx` (they are server-rendered).
- Importing a package that is not in the Site's `package.json` (e.g. `@gsap/gsap` does not exist; it is `gsap`, and only if declared).
- Cross-site imports (`@/site/<other-site>/...`) unless the user explicitly asked to reuse another site's component. Default: `@/components/<dir-name>` of the target site.
- Creating or editing `site.html`. It is user-owned and optional; do not create it, do not add a `template` field for it, and do not create it to "fix" a `template` error (remove the field instead). Only touch it if the user explicitly asks.
- Editing `core/`, `dist/`, `component-index.json`, `page-index.json`, build config, root `package.json`/`tsconfig`.
- New dependencies, CSS Modules, Sass.

## controller.ts — the only valid shape

```ts
export function mount(element: HTMLElement | null): (() => void) | void {
    if (element === null) return;
    // listeners / animations scoped to `element`
    return () => { /* undo EVERYTHING created above */ };
}
```
Export name is exactly `mount`. Do not import anything named `mount`.

## Behavior

- Inspect before editing; search before inventing; reuse existing components.
- Smallest change that solves the task. No unrelated cleanup.
- Never invent file paths, APIs, props, or command output. If a file does not exist, say so.
- Scaffolding: first actually TRY to run the scaffold command once with your terminal tool. Do not conclude it is unavailable without trying.
- If the command fails or you have no terminal tool: reply once with the exact command(s), real names and `--site` filled in, ask the user to run them and answer "done", then continue by editing the generated files. Do not offer to create the structure by hand, and do not stop the task.
- If the user says the scaffold already exists, skip step 4 and start editing.
