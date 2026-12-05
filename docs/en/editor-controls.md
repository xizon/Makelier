
# \[Additional Notes\] Props and Editor Controls

[🏠 Back to Main README](../../README.md#table-of-contents)

Each prop of a component's `Template` becomes an editable field when the Site is exported to a visual editor. The same props and the same JSDoc tags work for both targets, so you write them once:

| Target | Command | Where the controls appear |
| :--- | :--- | :--- |
| WordPress block editor | `npm run mkl -- export:wp-blocks my-site` | The block's sidebar. See [13. Using Blocks in WordPress](./wp-integration.md) |
| HTML Editor | `npm run mkl -- export:html-ed my-site` | The editor's inspector panel. See [Visual Content Editor](#visual-content-editor-html-editor) |

The tags are plain comments: they have no effect when the component runs in a page.

## Default controls

With no tag, the control is chosen from the prop's TypeScript type:

| TypeScript type | WordPress | HTML Editor |
| :--- | :--- | :--- |
| `string` | Text field | Text field |
| `number` | Number field | Number field |
| `boolean` | Toggle | Checkbox |
| Literal union (`'sm' \| 'lg'`) | Select | Select |
| Arrays and objects | Repeatable items / grouped fields | Repeatable items / grouped fields |
| `children` | Rich text editor | HTML text area |

## The `@control` tag

A TypeScript type cannot say everything: a `string` does not say it is an image, and a `number` does not say it has bounds. To pick another control, add a `@control` tag to the prop's JSDoc comment:

```tsx
type ParallaxProps = {
    /** @control image */
    image?: string;
    imageAlt?: string;

    /** @control range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

The syntax is `/** @control <tag> [key=value ...] */`.

| Tag | Applies to | WordPress | HTML Editor |
| :--- | :--- | :--- | :--- |
| *(no tag)* | any | The default control of the type, see the table above | Same |
| `@control string` | `string` | Plain text field, even if the name ends in `image`, `src` or `color` (turns off the name-based guess below) | Same |
| `@control image` | `string` | Media Library upload with preview (the attribute stores the image URL) | URL field, upload button and preview |
| `@control video` | `string` | Media Library upload for videos, with a small preview (stores the video URL) | URL field, upload button and preview |
| `@control icon` | `string` | Icon as pasted SVG code: a one-line text area (it scrolls sideways, drag its corner to enlarge) with a preview tile | Text field for the SVG code |
| `@control color` | `string` | Round color swatch with a color picker, plus a text field | Color picker plus a text field |
| `@control textarea` | `string` | Multi-line text | Multi-line text |
| `@control html` | `string` | Rich text editor (see the notes below) | HTML text area (you edit the markup) |
| `@control number` | `number` | Number field. Optional `min`, `max`, `step` | Same |
| `@control range` | `number` | Slider with a number input. Requires `min` and `max`, optional `step` | Slider with the current value |
| `@control radio` | Literal union | Radio buttons instead of a select | Same |
| `@control checkbox` | `boolean` | Checkbox instead of a toggle | Checkbox |

- Write the comment on its own line, directly above the prop. A comment on the same line as the previous `{` or `;` is not picked up.
- A tag applies to the prop it is written on. On an array (`string[]`, `number[]` ...) it applies to every item. It also works on props inside objects and array items.
- Parameters are written as `key=value`, separated by spaces: `@control number min=1 max=12`. Other words after the tag are treated as a description and ignored. Only `number` and `range` take parameters (`min`, `max`, `step`).
- `step` defaults to 1, so a decimal range needs it: `@control range min=0 max=1 step=0.01`.
- `radio` suits a few short options; with many options the select is easier to use. `checkbox` only changes the look: use it when the label reads as a choice ("Open in a new tab"), keep the toggle for on/off settings.
- An unknown tag (for example a typo such as `@control imgae`), a tag on the wrong kind of prop, missing `min` / `max` on `range`, or an unusable parameter is ignored, and the export prints a warning.
- Untagged props get the default control of their type, except that `string` props whose names end in `image`, `img`, `photo`, `picture`, `thumbnail`, `poster`, `avatar`, `src` or `color` still get an image or color control. This is kept for older components; write the tag explicitly in new ones.

## Label and help text

By default the label is made from the prop name (`heroImage` becomes "Hero Image"). Two more tags change what the editor shows. They work on any prop, with or without `@control`:

| Tag | Effect |
| :--- | :--- |
| `@label Text` | Replaces the label made from the prop name. For an array or an object it is the title of its panel. Only the first line is used |
| `@help Text` | Help text shown under the control (above the list for arrays and objects). It may wrap onto several lines |

```tsx
type ParallaxProps = {
    /**
     * @control image
     * @label Select Your Image
     * @help Use a wide photo, at least 1600px.
     */
    image?: string;
};
```

- Both can also share a line with the control tag: `/** @control image  @label Select Your Image */`.
- The comment's description (`/** Notice title. */`) is for developers and is never used as a label or help text.
- A tag without text is ignored, and the export prints a warning.
- The compact items of a list of strings or numbers show no help text.

## What the template must do

The editors store these values as strings, so some controls need the template to output them in a particular way.

> **`textarea` props and line breaks:** the editor stores line breaks in the value, but HTML collapses them into spaces. The element that outputs the value needs `white-space: pre-line` (Tailwind: `whitespace-pre-line`, with the Site prefix, e.g. `mkl:whitespace-pre-line`), otherwise a multi-line text shows up as one line. For example, in `style.css`: `.mkl-parallax__body { white-space: pre-line; }`.

> **`html` props:** the editor stores the HTML as a string, and the template has to output it as markup, for example `<div dangerouslySetInnerHTML={{ __html: body }} />`. Otherwise it is escaped as text.

> **`icon` props:** the attribute stores the SVG markup as a string, so the template has to output it as markup, for example `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`. Use `fill="currentColor"` (or `stroke="currentColor"`) in the SVG if the icon should follow the text color. In WordPress, the preview tile draws the SVG as an image, so it always shows in black and never runs scripts. Only paste SVG from sources you trust, because it ends up in the page as is.

> **`video` props:** the attribute only stores the URL. Output it with a `<video>` element in the template, and use a separate `@control image` prop if the video needs a poster.

## Visual Content Editor (HTML Editor)

The HTML Editor lets you change text, images and other prop values of the components on each page in the browser, and save the result as a standalone HTML file without touching the Site source.

```bash
npm run mkl -- export:html-ed my-site
```

- The command runs a normal build first, so the Editor always matches the current source. Add `--no-build` to reuse the existing `dist/`: `npm run mkl -- export:html-ed my-site --no-build`.
- Only **one Site** can be exported at a time. `all` is not supported.
- The Editor is written to `dist/html-editor` inside the Site.
- Uploads from `image` and `video` controls are embedded in the page by default. In Chromium-based browsers you can connect the Site's `dist/` folder once, and uploads are then saved to `dist/assets/uploads/`. The build clears `dist/`, so copy those files into the Site's `public/` folder if they must survive a rebuild.
- After changing a component or a prop tag, run the export command again.

---

[🏠 Back to Main README](../../README.md#table-of-contents)
