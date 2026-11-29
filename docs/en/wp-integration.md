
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

A `string` prop cannot say what it holds, so by default it is a plain text field. To pick another control, add a `@makelier` tag to the prop's JSDoc comment:

```tsx
type ParallaxProps = {
    /** @makelier image */
    image?: string;
    imageAlt?: string;
    title?: string;
};
```

| Tag | Editor control |
| :--- | :--- |
| *(no tag)* | Text field |
| `@makelier string` | Plain text field, even if the name ends in `image`, `src` or `color` (turns off the name-based guess below) |
| `@makelier image` | Media Library upload with preview (the attribute stores the image URL) |
| `@makelier color` | Color picker |
| `@makelier textarea` | Multi-line text |
| `@makelier html` | Rich text editor (see the note below) |

- The tag only applies to `string` props. On a `string[]`, it applies to every item. It also works on props inside objects and array items.
- Props of any other type (number, boolean, literal unions, arrays of objects) are inferred from their type and need no tag.
- Untagged props stay plain text fields, except that names ending in `image`, `img`, `photo`, `picture`, `thumbnail`, `poster`, `avatar`, `src` or `color` still get an image or color control. This is kept for older components; write the tag explicitly in new ones.
- An unknown tag (for example a typo such as `@makelier imgae`) or a tag on a non-string prop is ignored, and the export prints a warning.
- The tags are plain comments: they have no effect when the component runs in a page.

> **`textarea` props and line breaks:** the editor stores line breaks in the value, but HTML collapses them into spaces. The element that outputs the value needs `white-space: pre-line` (Tailwind: `whitespace-pre-line`, with the Site prefix, e.g. `mkl:whitespace-pre-line`), otherwise a multi-line text shows up as one line. For example, in `style.css`: `.mkl-parallax__body { white-space: pre-line; }`.

> **`html` props:** the editor stores the HTML as a string, and the template has to output it as markup, for example `<div dangerouslySetInnerHTML={{ __html: body }} />`. Otherwise it is escaped as text.

## 13.4 FAQ

<details>
<summary>👉 [Click to expand]</summary>

- Only one Site can be exported per run. To export multiple Sites, run the command separately for each.
- After changing a component, run the export command again and reinstall or overwrite the plugin in WordPress for the changes to take effect.

</details>


---


[🏠 Back to Main README](../../README.md#table-of-contents)
