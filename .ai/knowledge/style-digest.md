# Style digest (short version of style-rules.md)

The full `style-rules.md` stays the source of truth. Read it only for edge cases
(colon-style legacy names, inline styles, third-party libraries).

## 1. Prefix — read it, never guess
Open `sites/<site>/src/styles/tailwind.css` and find `@import "tailwindcss" prefix(xxx);`.
Examples below use `mkl`.

| What | Form | Example |
|---|---|---|
| Tailwind utility | `prefix:` (colon) | `mkl:flex mkl:items-center` |
| Custom class | `prefix-` (hyphen) | `mkl-product-card`, `mkl-product-card__title`, `mkl-product-card--dark` |
| Custom ID | `prefix-` (hyphen), mandatory | `id="mkl-gallery"` |

- No prefix configured → plain Tailwind (`flex`), no invented prefix; custom names stay namespaced and colon-free.
- Variants go AFTER the prefix: `mkl:md:flex`, `mkl:hover:bg-black` (never `md:mkl:flex`).
- Never create new colon-style custom names (`mkl:primary-menu`).
- Never mix prefixed and unprefixed custom class styles in one Site.

## 2. Tailwind first
Use utilities by default. Custom CSS only for keyframes, complex pseudo/selector, masks, gradients, SVG, third-party integration.
Do not duplicate the same style in utilities and `style.css`.

## 3. Namespacing (BEM)
Custom class names carry the component/page name: `.mkl-pricing-cards`, `.mkl-pricing-cards__title`, `.mkl-pricing-cards--wide`.
Forbidden generic names: `.container`, `.title`, `.wrapper`, `#content`.
Use nested CSS under the root class; no bare global selectors (`div`, `button`, `*`).

## 4. Where styles live
- Component: `components/<name>/style.css`, imported at the top of `template.tsx` (`import './style.css';`).
- Page: `pages/<name>/style.css`, imported in `index.tsx`, after `@/styles/tailwind.css`.
- Page `bodyClass` (manifest): page-scoped, prefix + hyphen, e.g. `"mkl-about-us"`.
- No CSS Modules, no Sass/SCSS, no hashed class names.

## 5. Controller hooks
In `controller.ts` select with `data-*` attributes or direct references (`element.querySelector('[data-x]')`), not styling classes.
If you rename an ID, update every reference (`href="#..."`, `getElementById`, `querySelector`).

## 6. Third-party classes
Never rename or prefix library classes (`swiper`, `swiper-wrapper`, ...). Wrap them in your own namespaced element.

## 7. Inline styles
Allowed only for dynamic prop-driven values or when the user asks. Use `style={{ backgroundColor: color }}` (camelCase object). Cannot do hover/media/keyframes.

## Checklist
- [ ] prefix read from `tailwind.css`
- [ ] utilities use `prefix:`, custom classes/IDs use `prefix-`, variants after prefix
- [ ] custom names namespaced by component/page, no generic names
- [ ] all IDs prefixed, every reference updated
- [ ] styles scoped to the root class, stylesheet imported
