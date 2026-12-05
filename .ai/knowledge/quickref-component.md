# Component quickref (short version of component-rules.md)

Scaffold first: `npm run create:component -- "Product Gallery" --site <site>`, then edit the generated files.
Example prefix below is `mkl`. **Use the Site's real prefix** from `src/styles/tailwind.css`.

```
sites/<site>/src/components/product-gallery/
  template.tsx   controller.ts   style.css   index.ts   manifest.json   examples.md
```
All 6 files by default. Lighter forms (no style.css / no controller.ts) only if the user asks.
A component must never consist of only `controller.ts`.

## index.ts — exactly this one line, nothing else

```ts
export { Template as default } from './template';
```

## template.tsx — server-rendered HTML, no browser APIs

```tsx
import './style.css';

interface ProductGalleryProps {
    title?: string;
    children?: any;
}

export function Template({ title = 'Gallery', children }: ProductGalleryProps) {
    return (
        <section className="mkl:grid mkl:gap-4 mkl-product-gallery" data-product-gallery>
            <h2 className="mkl-product-gallery__title">{title}</h2>
            <div className="mkl-product-gallery__grid">{children}</div>
        </section>
    );
}
```
- Named export `Template`. One root element. Config for the controller goes through `data-*` on the root.
- No `window` / `document`, no side effects, no `<script>`, no mount/registration code, no `h` import.
- Tailwind utilities: `mkl:` (colon). Custom classes/IDs: `mkl-` (hyphen), namespaced by component name.

### Editor controls

Add a `@control` JSDoc tag when a prop needs more than the default control of its type, so `export:wp-blocks` and `export:html-ed` give the right control:

```tsx
interface HeroProps {
    /** @control image */
    image?: string;      // media upload
    imageAlt?: string;   // alt text: no tag
    /** @control range min=0 max=1 step=0.1 */
    overlay?: number;    // slider
    /** @control radio */
    align?: 'left' | 'center' | 'right';   // radio buttons
}
```
Tags: `image` · `video` · `icon` (inline SVG) · `color` · `textarea` · `html` (string) · `number` · `range` (number, `min= max= step=`) · `radio` (union) · `checkbox` (boolean) · `string` (only to force a plain text field for a prop whose name looks like an image/color but is not). `range` needs `min` and `max`; decimal ranges need `step`.
A `textarea` value keeps its line breaks: the element that outputs it needs `white-space: pre-line` (`.mkl-x__body { white-space: pre-line; }` or `mkl:whitespace-pre-line`).
The comment goes on its own line above the prop. `@label Text` renames a field and `@help Text` adds a hint under it; only when the prop name alone is unclear. Rules and when to use which: `component-rules.md`.

### ❌ Wrong template (seen in practice)

```tsx
import type { ComponentProps } from 'react';                       // ❌ no React, not even types
export const Gallery = ({ images }: GalleryProps) => (              // ❌ must be: export function Template(...)
    <div className="grid grid-cols-3 gap-4">                        // ❌ utilities need the prefix: mkl:grid mkl:grid-cols-3
        {images.map((src, i) => <img key={i} src={src} />)}         // ❌ no key=, and no ./style.css import
```
Also never create `src/main.tsx` / `App.tsx` / `mount('#root')`: there is no app entry.

## controller.ts — browser behavior (mount + cleanup)

```ts
import gsap from 'gsap'; // only if "gsap" is in the Site's package.json

export function mount(element: HTMLElement | null): (() => void) | void {
    if (element === null) return;

    const items = Array.from(element.querySelectorAll<HTMLElement>('[data-gallery-img]'));
    const cleanups: Array<() => void> = [];

    items.forEach((item) => {
        const enter = () => gsap.to(item, { scale: 1.05, duration: 0.4 });
        const leave = () => gsap.to(item, { scale: 1, duration: 0.4 });
        item.addEventListener('mouseenter', enter);
        item.addEventListener('mouseleave', leave);
        cleanups.push(() => {
            item.removeEventListener('mouseenter', enter);
            item.removeEventListener('mouseleave', leave);
        });
    });

    return () => {
        cleanups.forEach((fn) => fn());
        gsap.killTweensOf(items);
        gsap.set(items, { clearProps: 'transform' });
    };
}
```
- Export is named `mount`. Never import a `mount`, never call it, never register it.
- Query only inside `element`, prefer `data-*` hooks over class selectors.
- Cleanup must undo everything: listeners, observers, timers, rAF, GSAP tweens/ScrollTriggers, DOM you added.
- Only import packages declared in the Site's `package.json` (`gsap`, not `@gsap/gsap`).
- Static things like `cursor: pointer` go in `style.css`, not in a tween.

## style.css — component-scoped

```css
.mkl-product-gallery {
    .mkl-product-gallery__grid { display: grid; gap: 16px; }
    .mkl-product-gallery__img { cursor: pointer; }
}
```

## manifest.json

```json
{
    "name": "product-gallery",
    "type": "component",
    "description": "Image grid with hover zoom.",
    "dependencies": { "gsap": "^3" }
}
```
`name` = directory name. `dependencies` must exist in the Site's `package.json`. Write a useful `description` (used by `component-index.json`).

## examples.md — required, must match the real implementation

````markdown
# ProductGallery

## Overview

Image grid with a hover zoom.

## Examples

### Basic Usage

```tsx
<ProductGallery title="Our Work">
    <img data-gallery-img src="/a.jpg" alt="A" />
</ProductGallery>
```

## API Reference

| Parameter | Type | Default | Required | Description |
|---|---|---|---|---|
| `title` | `string` | `'Gallery'` | - | Section heading. |

## Dependencies

- [GSAP](https://gsap.com) - hover animation
````
Each ```tsx block is ONE bare JSX expression: no `import`, no `export`, no `return`, no `...`. Name the component by its directory in PascalCase (`product-gallery` → `ProductGallery`). Document only props that really exist.

## Done checklist
- [ ] 6 files present, directory kebab-case = manifest `name`
- [ ] `index.ts` is the exact one-liner
- [ ] template has no browser APIs; controller exports `mount` with full cleanup
- [ ] `examples.md` matches the implementation
- [ ] media-URL / color / long-text / HTML string props carry a `@control` tag; `range` / `number` / `radio` / `checkbox` only where `component-rules.md` says so
- [ ] each `@control textarea` prop is output with `white-space: pre-line`
- [ ] `node tools/ai/check-ai.mjs <site>` prints no ERROR
