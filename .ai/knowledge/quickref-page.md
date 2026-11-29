# Page quickref (short version of page-rules.md)

Scaffold first: `npm run create:page -- "About Us" --site <site>`, then edit the 3 generated files.

```
sites/<site>/src/pages/about-us/
  index.tsx       # page structure + component placement (server-rendered)
  style.css       # page-only styles (only if needed)
  manifest.json   # name, type, output, bodyClass, seo
```
Page directory is kebab-case. Never name a page `index`.

## index.tsx — copy this shape exactly

```tsx
// Global styles
import '@/styles/tailwind.css';

// Custom styles
import './style.css';

// Components
import Header from '@/components/header';
import Footer from '@/components/footer';

export default function AboutUsPage() {
    return (
        <main>
            {`<!-- Header -->`}
            <Header />
            <Footer />
        </main>
    );
}
```

Order: global css → page css → components → default export (PascalCase function).

## Rules

- Component import = **default import** from `@/components/<directory-name>` (kebab-case dir name, no file name, no `{ }`).
- Every imported component is used in JSX; every JSX component is imported and exists in `component-index.json`.
- No `<html>`, `<head>`, `<body>`. No `window`/`document`. No scripts. No mount code. No runtime import.
- Interaction/animation belongs to a component's `controller.ts`, never the page.
- Comments in JSX: `{`<!-- text -->`}`.
- Link to another page: `<a href="./other-page.html">` (target must exist in `page-index.json`).

## ❌ Wrong (seen in practice)

```tsx
import { h } from 'tsx-dom';                          // ❌ no JSX runtime
import { Footer } from '@/site/letmesee/components/Footer'; // ❌ cross-site + named import + wrong path
```
✅ Same site, default import, directory name:
```tsx
import Footer from '@/components/footer';
```
Cross-site is allowed only if the user asked for it:
`import Footer from '@/site/<source-site>/components/footer';` (then run `npm run build -- all`).

## manifest.json

```json
{
    "name": "about-us",
    "type": "page",
    "output": "about-us.html",
    "bodyClass": "mkl-about-us",
    "seo": { "title": "About Us", "description": "..." }
}
```
`name` = directory name. There is NO `entry` field. `bodyClass` is page-scoped and uses the Site prefix + hyphen (e.g. `mkl-about-us`).

## style.css

```css
.mkl-about-us {
    .mkl-about-us__hero { padding: 80px 0; }
}
```
Namespace every custom class with the page name. Tailwind utilities first; custom CSS only when utilities cannot do it.

## Done checklist
- [ ] 3 files, `name` matches directory, no `entry`
- [ ] imports in the required order, all used, all exist
- [ ] no browser code, no runtime import
- [ ] `node tools/ai/check-ai.mjs <site>` prints no ERROR
