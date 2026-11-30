# Component Rules

A component directory (kebab-case) in `sites/<site>/src/components/<name>/` contains 6 files in its full form:

```text
template.tsx
controller.ts
style.css
index.ts
manifest.json
examples.md
```

## Authoring forms (strongly recommended default, flexible when requested)

The **full three-layer form** (above; what `create:component` scaffolds) is the default. Keep Template / Controller / Style separated unless a lighter form is explicitly justified below. It is a recommended practice, not a hard rule, and lighter forms are fully supported:

| Form | Files | How |
|---|---|---|
| **Full three-layer** (default) | all 6 | Template / Controller / Style separated |
| **No stylesheet** | omit `style.css` | `template.tsx` has no `import './style.css'`; style with Tailwind utilities and/or inline `style={{ ... }}` (see `style-rules.md` section 8). Keep `controller.ts` if the component has interaction |
| **Static, no controller** | also omit `controller.ts` | Only for components with zero browser behavior. `index.ts` is identical to the other forms; the build uses a no-op mount automatically. |

When to use a lighter form:
- Use one **only when the user asks** for it ("inline styles", "single file", "lightweight"), or when **modifying a component that already uses it**. Preserve an existing component's form; never convert a component between forms unless asked.
- Otherwise use the full form, and especially for components that are interactive, animated, or reused across Sites.
- To grow a lightweight component: add `style.css` and import it in `template.tsx`, or add `controller.ts`.

Always required, in every form: `template.tsx`, `index.ts`, `manifest.json`, `examples.md`. **Browser code never goes in `template.tsx`**: templates are rendered on the server at build time, so `window` / `document` would throw `ReferenceError`. All interaction lives in `controller.ts`.

**Important:** Every component must include complete and accurate documentation in `examples.md`. Creating or modifying component source files must be accompanied by creating or updating the corresponding documentation. Do not consider a component complete until its documentation is also updated.

For complete styling, prefix, naming, escaping, and isolation rules, see **[style-rules.md](./style-rules.md)**. For end-to-end creation and modification steps, see **[create-component/SKILL.md](../skills/create-component/SKILL.md)**.

## template.tsx (Build-time Static HTML)

- Imports `./style.css` (full form; omitted in the no-stylesheet forms).
- Exports `Template` (named export, consumed by `index.ts`).
- Use typed props with defaults.
- Pass configuration to the controller through `data-*` attributes on the root node.
- The root element must exist.
- Comments are written as `{\`<!-- text -->\`}`.
- Accept `children` when the component is a container.
- No browser APIs. No side effects.
- Do not write `data-component` or any mount/registration script: the server injects them.

### WordPress block controls (prop annotations)

When a Site is exported with `export:wp`, each `Template` prop becomes a Block attribute, and its sidebar control comes from the TypeScript type (`string` → text field, `number` → number field, `boolean` → toggle, literal union → select). A type cannot say everything, so the prop can carry a `@type` JSDoc tag: `/** @type <tag> [key=value ...] */`.

```tsx
type Props = {
    /** @type image */
    image?: string;
    imageAlt?: string;
    /** @type range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

| Tag | Applies to | Control |
|---|---|---|
| *(none)* | any | default control of the type |
| `@type string` | `string` | plain text field; only needed when the prop name accidentally ends in `image`, `src` or `color` but the value is not one |
| `@type image` | `string` | media library upload with preview (stores the URL) |
| `@type video` | `string` | media library upload for videos (stores the URL) |
| `@type icon` | `string` | pasted SVG code in a one-line text area, with a preview tile |
| `@type color` | `string` | round swatch + color picker |
| `@type textarea` | `string` | multi-line text |
| `@type html` | `string` | rich text editor (the template must output it with `dangerouslySetInnerHTML`) |
| `@type number` | `number` | number field; optional `min` `max` `step` |
| `@type range` | `number` | slider; `min` and `max` required, `step` optional |
| `@type radio` | literal union | radio buttons instead of a select |
| `@type checkbox` | `boolean` | checkbox instead of a toggle |

When to use which (annotate only when it clearly applies; untagged is the normal case):
- `icon`: the prop holds inline SVG markup. The template must output it with `dangerouslySetInnerHTML`, wrapped in an element with `aria-hidden="true"` when the icon is decorative, and the SVG should use `currentColor` to follow the text color. Do not use `icon` for an icon name or an image URL.
- `image` / `video`: the prop holds a media URL. `color`: a CSS color value. `textarea`: long text. `html`: markup. Alt text, captions, labels and ids stay unannotated.
- `range`: a number with a natural fixed span that is adjusted by feel (overlay opacity `min=0 max=1 step=0.01`, a speed, a 1 to 5 count). `number` with bounds: a number that must stay in range but a slider would be silly (a column count). A free-form number (price, year) stays untagged.
- `radio`: at most 4 short options (alignment, layout). More options stay a select. Never add `radio` just because a union exists.
- `checkbox`: rare. Keep the default toggle for on/off settings; use `checkbox` only when the label reads as a choice.
- `step` defaults to 1: a decimal range without `step` is unusable.
- Write `@type`. `@makelier` is an older spelling that still works; never write it in new code. Never write `@type {…}` with braces: that is a TypeScript type annotation and is ignored.
- `@label Text` and `@help Text` work on any prop, with or without `@type`. Add `@label` only when the label made from the prop name would be unclear or misleading (`bg` → `@label Background image`); do not add it to every prop. Add `@help` for a constraint the user cannot see (size, format, what 0 or 1 means), in one short sentence. Do not copy the developer description into either tag. `@label` is one line; `@help` may wrap.
- Write the comment on its own line directly above the prop. A comment on the same line as a previous `{` or `;` is not picked up, so do not compress a props type into one line.
- On an array (`string[]`, `number[]`) the tag applies to every item. It also works on props inside object / array-item types.
- Parameters are `key=value` separated by spaces. Only `number` and `range` take any (`min`, `max`, `step`). Other words after the tag are ignored.
- **`@type textarea` needs a CSS rule.** The value keeps its line breaks, but HTML collapses them. The element that outputs the value must have `white-space: pre-line`: a custom class in `style.css` (e.g. `.mkl-parallax__body { white-space: pre-line; }`) or the Tailwind utility with the Site prefix (e.g. `mkl:whitespace-pre-line`; read the real prefix per `style-rules.md`). Do not convert the text with `split('\n')` / `<br>` unless the user asks.
- Never annotate arrays of objects or `children`: they are inferred from the TypeScript type.
- Write the tag explicitly. Do not rely on the prop name (`heroImage`, `bg`) to get an upload control.
- The tag is only a comment: it does not change how the component renders in a page. Only the tag names above are valid. An unknown tag, a tag on the wrong kind of prop or a bad parameter is ignored and the export prints a warning.
- When modifying a component, keep the tags that are already there.
- Mirrored in the product docs: `docs/*/wp-integration.md` (13.3).

## controller.ts (Browser)

```ts
export function mount(element: HTMLElement | null): (() => void) | void {
    if (element === null) return;

    // Listeners, observers, and animations scoped to `element`

    return () => {
        /* Undo everything */
    };
}
```

- The export must be named `mount`: the build finds and registers it automatically. Do not import it anywhere or call it yourself.
- Only modify or interact with the component's root node and its descendants.
- **Cleanup is mandatory.** It must undo everything created during mounting, including:
  - Event listeners.
  - `ResizeObserver`, `IntersectionObserver`, and `MutationObserver`.
  - Timers and `requestAnimationFrame`.
  - GSAP tweens, ScrollTriggers, and timelines (`kill()` / `revert()`).
  - Three.js geometries, materials, textures, and renderers (`dispose()`).
  - Dynamically added DOM elements.
- The function must be safe to run through mount → cleanup → mount again (e.g. React StrictMode and `export:react`).
- Import libraries as ES modules. External dependencies are handled by the build configuration.

## Styling

All styling rules live in **[style-rules.md](./style-rules.md)**. Component-specific points:
- Custom CSS (if any) lives in `style.css`, imported by `template.tsx`, namespaced with the component name (BEM-style: `__element`, `--modifier`), e.g. `.mkl-pricing-cards__title`.
- Tailwind utilities first; inline `style={{ ... }}` is allowed as described in `style-rules.md` section 8.
- In `controller.ts`, prefer `data-*` hooks or element references over querying prefixed class names.

## index.ts (Component Entry)

```ts
export { Template as default } from './template';
```

- The component entry exports the template as the default export.
- This one line is the whole file, in every form. Do not add `registerComponent`, runtime imports, or other code; do not rename `Template`.
- Component registration and mounting are handled automatically.
- The plugin reads `manifest.json` to get the registered component name and automatically detects whether `controller.ts` exists.
- If `controller.ts` exists, its *mount* function is registered as the component controller. Otherwise, a no-op mount function is used, equivalent to `mount(element) { if (element === null) return; return () => {}; }`.


## manifest.json

| Field | Required | Notes |
|---|---|---|
| `name` | ✅ | Same as directory name |
| `type` | ✅ | Always `"component"` |
| `version` | - | Component version |
| `description` | - | Component description |
| `dependencies` | - | JS libraries used (e.g. `gsap`, `three`) with versions; must exist in the target Site's `package.json` |
| `assets` | - | Static asset paths; files must exist in the Site's `public/` directory |

Write `description` so that `component-index.json` is useful for later component discovery and reuse.

## examples.md (Component Documentation)

**Every component must have a complete `examples.md` file.** This file is the component's usage documentation and must be maintained together with its source code.

### Documentation Requirements

- Create `examples.md` when creating a new component and update it whenever templates, props, behavior, dependencies, or usage change.
- Document the actual implementation. Never invent props, parameters, defaults, features, or dependencies.
- Basic Usage is required; Advanced Usage is optional (include only when genuinely supported).
- API Reference must document all public parameters (or explicitly state none exist).
- Dependencies must reflect actual external libraries in `manifest.json` / `package.json` (do not list built-in browser APIs).
- Use the target Site's actual Tailwind prefix in code examples (do not blindly copy `mkl` if the Site uses another prefix or none).

### Example Code Format

Every ` ```tsx ` block under `## Examples` is **one bare JSX expression**: the usage itself, as it would be written inside a page. Tooling (a component playground, validation) compiles and renders each block, so it must be complete on its own.

- Use `#` only for the component name.
- Use `## Overview` only for a general introduction to the component.
- Use `## Examples` as the entry point for the demo section.
- Each `###` corresponds to an individual demo.
- No `import`, no `export`, no function wrapper, no `return`. Import statements are not needed: the component name tells the reader and the tooling what to import.
- **Name components by their directory name in PascalCase**: `pricing-cards` -> `PricingCards`, `scene-item` -> `SceneItem`, `hero-3d` -> `Hero3D`. Do not invent aliases (no `SiteFooter` for `footer`, no `MyComponent`). Pages may import under any local name; examples always use this one.
- Other components used in the same example follow the same rule and are listed under Dependencies.
- One root element. For sibling roots, wrap them in a fragment: `<>...</>`.
- No placeholders (`...`, `// add here`, `{/* content */}`). Give children minimal real content so the example renders as written.
- Show only the usage. Page structure (`<main>`, other sections) appears only when the example is about it, for example a required sibling target.
- A component's import path is always `@/components/<directory-name>` (cross-Site: `@/site/<site>/components/<directory-name>`); it is not repeated in each example.

### Required Documentation Structure

````markdown
# {Component Name}

## Overview

[Briefly describe what this component does and its main behavior.]

## Examples

### Basic Usage

This example shows the basic usage.

```tsx
<ComponentName title="Hello World">
    <button className="mkl:rounded mkl:px-4 mkl:py-2">Click Me</button>
</ComponentName>
```

### Advanced Usage

[Add this section only if the component has advanced usage examples.]

```tsx
<ComponentName title="Hello World" size="large" />
```

## API Reference

| Parameter | Type | Default | Required | Description |
|---|---|---|---|---|
| `name` | `string` | - | ✅ | Unique identification. |
| `attr` | `number` | `1` | - | Property description. |

[Replace the example parameters above with the actual component parameters.]

## Dependencies

- [Library Name](URL) - Version or usage notes
````

## Checklist

### Files & Structure
- [ ] Full form: all 6 files are present. Lightweight form: only `style.css` and/or (static components) `controller.ts` are omitted, the form was requested or already existed, and `template.tsx`, `index.ts`, `manifest.json`, `examples.md` are present.
- [ ] Directory name is kebab-case and matches `manifest.json` `name` (the registered component name comes from it).
- [ ] `index.ts` is exactly `export { Template as default } from './template';`.

### Template & Controller
- [ ] `template.tsx` has a root element, imports `./style.css` (if the component has one), and contains no browser APIs or side effects (it is server-rendered).
- [ ] `controller.ts` (if present) exports `mount` and scopes all DOM queries/mutations to `element` and returns a complete cleanup function (safe for mount → cleanup → mount).
- [ ] Props that hold an image/video URL, a color, long text or HTML carry the matching `@type` tag; `range` / `number` / `radio` / `checkbox` only where the rules in WordPress block controls say so; no other props are annotated.
- [ ] `@label` / `@help` appear only where the prop name alone would not be clear, never on every prop.
- [ ] Every `@type textarea` prop is output by an element with `white-space: pre-line` (CSS class or Site-prefixed Tailwind utility).

### Styling
- [ ] Follows all rules and checklist items in **[style-rules.md](./style-rules.md)** (Tailwind first, Site prefix verified, component namespace on custom classes, `prefix:` only for Tailwind utilities and `prefix-` for custom classes and IDs (any colon-style custom name escaped), no mixing prefixed/unprefixed custom classes, inline styles only as allowed in section 8).

### Metadata & Documentation
- [ ] Dependencies and assets are declared in `manifest.json` and present in the target Site.
- [ ] `examples.md` follows the required structure and accurately matches the current implementation, props, prefix, and dependencies.
- [ ] Every example is a bare JSX expression following Example Code Format: no `import` / `export` / function wrapper, no `...` placeholders, components named by their PascalCase directory name.
