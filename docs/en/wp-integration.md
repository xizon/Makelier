
# 13. Using Blocks in WordPress

[🏠 Back to Main README](../../README.md#table-of-contents)


Components in a Site can be exported as a WordPress Gutenberg plugin and used as Blocks in the block editor.

> Only **one Site** can be exported at a time. `all` is not supported.

## 13.1 Export with a Command  (Recommended)

> The exported package will be placed in the `dist-wp` directory.

Specify a Site:
```bash
npm run export:wp -- my-site
```

## 13.2 Use in WordPress

1. Run the export command above to generate the Gutenberg plugin for the Site.
2. Install the generated plugin in WordPress (upload it via "Plugins → Add New → Upload Plugin" in the admin, or place it in the `wp-content/plugins/` directory).
3. Activate the plugin on the "Plugins" page.
4. Edit a post or page, click "+" in the block editor, and search for the component name to insert the matching Block.

## 13.3 Props and Editor Controls

Each prop of a component's `Template` becomes a Block attribute, and the sidebar control is chosen from the prop's TypeScript type:

| TypeScript type | Editor control |
| :--- | :--- |
| `string` | Text field |
| `number` | Number field |
| `boolean` | Toggle |
| Literal union (`'sm' \| 'lg'`) | Select |
| Arrays and objects | Repeatable items / grouped fields |
| `children` | Rich text editor |

A TypeScript type cannot say everything: a `string` does not say it is an image, and a `number` does not say it has bounds. To pick another control, add a `@type` tag to the prop's JSDoc comment:

```tsx
type ParallaxProps = {
    /** @type image */
    image?: string;
    imageAlt?: string;

    /** @type range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

The syntax is `/** @type <tag> [key=value ...] */`. `@type` is also TypeScript's own tag for type annotations such as `@type {string}`; Makelier only reads `@type` followed by one of the tags below, and ignores a type written in braces. The older spelling `@makelier <tag>` still works.

| Tag | Applies to | Editor control |
| :--- | :--- | :--- |
| *(no tag)* | any | The default control of the type, see the table above |
| `@type string` | `string` | Plain text field, even if the name ends in `image`, `src` or `color` (turns off the name-based guess below) |
| `@type image` | `string` | Media Library upload with preview (the attribute stores the image URL) |
| `@type video` | `string` | Media Library upload for videos, with a small preview (stores the video URL) |
| `@type icon` | `string` | Icon as pasted SVG code: a one-line text area (it scrolls sideways, drag its corner to enlarge) with a preview tile |
| `@type color` | `string` | Round color swatch with a color picker, plus a text field |
| `@type textarea` | `string` | Multi-line text |
| `@type html` | `string` | Rich text editor (see the note below) |
| `@type number` | `number` | Number field. Optional `min`, `max`, `step` |
| `@type range` | `number` | Slider with a number input. Requires `min` and `max`, optional `step` |
| `@type radio` | Literal union | Radio buttons instead of a select |
| `@type checkbox` | `boolean` | Checkbox instead of a toggle |

- Write the comment on its own line, directly above the prop. A comment on the same line as the previous `{` or `;` is not picked up.
- A tag applies to the prop it is written on. On an array (`string[]`, `number[]` ...) it applies to every item. It also works on props inside objects and array items.
- Parameters are written as `key=value`, separated by spaces: `@type number min=1 max=12`. Other words after the tag are treated as a description and ignored. Only `number` and `range` take parameters (`min`, `max`, `step`).
- `step` defaults to 1, so a decimal range needs it: `@type range min=0 max=1 step=0.01`.
- `radio` suits a few short options; with many options the select is easier to use. `checkbox` only changes the look: use it when the label reads as a choice ("Open in a new tab"), keep the toggle for on/off settings.
- An unknown tag (for example a typo such as `@type imgae`), a tag on the wrong kind of prop, missing `min` / `max` on `range`, or an unusable parameter is ignored, and the export prints a warning.
- Untagged props get the default control of their type, except that `string` props whose names end in `image`, `img`, `photo`, `picture`, `thumbnail`, `poster`, `avatar`, `src` or `color` still get an image or color control. This is kept for older components; write the tag explicitly in new ones.
- The tags are plain comments: they have no effect when the component runs in a page.

### Label and help text

By default the sidebar label is made from the prop name (`heroImage` becomes "Hero Image"). Two more tags change what the editor shows. They work on any prop, with or without `@type`:

| Tag | Effect |
| :--- | :--- |
| `@label Text` | Replaces the label made from the prop name. For an array or an object it is the title of its sidebar panel. Only the first line is used |
| `@help Text` | Help text shown under the control (above the list for arrays and objects). It may wrap onto several lines |

```tsx
type ParallaxProps = {
    /**
     * @type image
     * @label Select Your Image
     * @help Use a wide photo, at least 1600px.
     */
    image?: string;
};
```

- Both can also share a line with the control tag: `/** @type image  @label Select Your Image */`.
- The comment's description (`/** Notice title. */`) is for developers and is never used as a label or help text.
- A tag without text is ignored, and the export prints a warning.
- The compact items of a list of strings or numbers show no help text.

> **`textarea` props and line breaks:** the editor stores line breaks in the value, but HTML collapses them into spaces. The element that outputs the value needs `white-space: pre-line` (Tailwind: `whitespace-pre-line`, with the Site prefix, e.g. `mkl:whitespace-pre-line`), otherwise a multi-line text shows up as one line. For example, in `style.css`: `.mkl-parallax__body { white-space: pre-line; }`.

> **`html` props:** the editor stores the HTML as a string, and the template has to output it as markup, for example `<div dangerouslySetInnerHTML={{ __html: body }} />`. Otherwise it is escaped as text.

> **`icon` props:** the attribute stores the SVG markup as a string, so the template has to output it as markup, for example `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`. Use `fill="currentColor"` (or `stroke="currentColor"`) in the SVG if the icon should follow the text color. The preview tile draws the SVG as an image, so it always shows in black and never runs scripts. Only paste SVG from sources you trust, because it ends up in the page as is.

> **`video` props:** the attribute only stores the URL. Output it with a `<video>` element in the template, and use a separate `@type image` prop if the video needs a poster.

## 13.4 FAQ

<details>
<summary>👉 [Click to expand]</summary>

- Only one Site can be exported per run. To export multiple Sites, run the command separately for each.
- After changing a component, run the export command again and reinstall or overwrite the plugin in WordPress for the changes to take effect.

</details>


---


[🏠 Back to Main README](../../README.md#table-of-contents)
