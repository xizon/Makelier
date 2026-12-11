
# \[附加说明\] 属性与编辑器控件

[🏠 返回项目主文档](../../README.zh-CN.md#table-of-contents)

组件 `Template` 的每个 prop，在 Site 导出到可视编辑器时都会变成一个可编辑的字段。两种导出目标使用同一套 prop 和同一套 JSDoc 标签，只需要写一次：

| 导出目标 | 命令 | 控件出现的位置 |
| :--- | :--- | :--- |
| WordPress 区块编辑器 | `npm run mkl -- export:wp-blocks my-site` | Block 的侧边栏，详见 [13. 在 WordPress 中使用 Block](./wp-integration.md) |
| HTML 编辑器 | `npm run mkl -- export:html-ed my-site` | 编辑器的属性面板，详见 [视觉内容编辑器](#视觉内容编辑器html-编辑器) |

标签只是普通注释，组件在页面里运行时不受任何影响。

## 默认控件

不写标签时，控件由 prop 的 TypeScript 类型决定：

| TypeScript 类型 | WordPress | HTML 编辑器 |
| :--- | :--- | :--- |
| `string` | 文本框 | 文本框 |
| `number` | 数字框 | 数字框 |
| `boolean` | 开关 | 复选框 |
| 字面量联合（`'sm' \| 'lg'`） | 下拉选择 | 下拉选择 |
| 数组、对象 | 可增删的条目 / 分组字段 | 可增删的条目 / 分组字段 |
| `children` | 富文本编辑器 | HTML 文本域 |

## `@control` 标签

TypeScript 类型无法表达所有信息：`string` 说不出"这是一张图片"，`number` 也说不出"有取值范围"。如果想换成其他控件，在 prop 的 JSDoc 注释里加一个 `@control` 标签：

```tsx
type ParallaxProps = {
    /** @control image */
    image?: string;
    imageAlt?: string;

    /** @control range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

写法是 `/** @control <标签> [key=value ...] */`。

| 标签 | 适用于 | WordPress | HTML 编辑器 |
| :--- | :--- | :--- | :--- |
| *（不写）* | 任意 | 该类型的默认控件，见上表 | 相同 |
| `@control string` | `string` | 强制为普通文本框，即使名称以 `image`、`src`、`color` 结尾（关闭下面提到的按名称猜测） | 相同 |
| `@control image` | `string` | 媒体库上传 + 预览（属性保存图片 URL） | URL 输入框、上传按钮和预览 |
| `@control video` | `string` | 媒体库上传视频，带小预览（属性保存视频 URL） | URL 输入框、上传按钮和预览 |
| `@control icon` | `string` | 图标，粘贴 SVG 代码：单行文本域（可横向滚动，拖动右下角可放大），旁边有预览块 | SVG 代码输入框 |
| `@control color` | `string` | 圆形色块 + 取色器，另有文本框 | 取色器 + 文本框 |
| `@control textarea` | `string` | 多行文本 | 多行文本 |
| `@control html` | `string` | 富文本编辑器（见下方说明） | HTML 文本域（直接编辑标记） |
| `@control number` | `number` | 数字框，可选参数 `min`、`max`、`step` | 相同 |
| `@control range` | `number` | 滑块 + 数字输入框。`min` 和 `max` 必填，`step` 可选 | 滑块，并显示当前值 |
| `@control radio` | 字面量联合 | 单选按钮，代替下拉选择 | 相同 |
| `@control checkbox` | `boolean` | 复选框，代替开关 | 复选框 |

- 注释要单独写一行，紧挨在 prop 上方。和前一个 `{` 或 `;` 写在同一行的注释不会被识别。
- 标签作用于它所在的 prop。标在数组（`string[]`、`number[]` 等）上时，作用于每一个元素；对象和数组元素内部的 prop 同样适用。
- 参数写成 `key=value`，用空格分隔：`@control number min=1 max=12`。标签后面的其他文字会被当作说明忽略。只有 `number` 和 `range` 有参数（`min`、`max`、`step`）。
- `step` 默认是 1，所以小数范围需要写：`@control range min=0 max=1 step=0.01`。
- `radio` 适合选项少而且文字短的情况，选项很多时下拉更好用。`checkbox` 只是外观不同：当标签读起来是一个"选择"（如"在新标签页打开"）时用它，普通的开/关设置继续用开关。
- 未知标签（比如拼错成 `@control imgae`）、标在类型不匹配的 prop 上、`range` 缺少 `min` / `max`、参数无法使用，这些都会被忽略，导出时会打印警告。
- 没写标签的 prop 使用其类型的默认控件；但名称以 `image`、`img`、`photo`、`picture`、`thumbnail`、`poster`、`avatar`、`src` 或 `color` 结尾的 `string`，仍会得到图片或颜色控件。这是为兼容旧组件保留的，新组件请显式写标签。

## 标题与提示文字

标题默认由 prop 名称生成（`heroImage` 变成 "Hero Image"）。再有两个标签可以改变编辑器里显示的内容，它们适用于任何 prop，有没有 `@control` 都可以：

| 标签 | 作用 |
| :--- | :--- |
| `@label 文字` | 替换由 prop 名称生成的标题。数组和对象则是其面板的标题。只取第一行 |
| `@help 文字` | 显示在控件下方的提示文字（数组和对象显示在列表上方）。可以写成多行 |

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

- 也可以和控件标签写在同一行：`/** @control image  @label Select Your Image */`。
- 注释开头的描述文字（`/** Notice title. */`）是写给开发者看的，不会被当作标题或提示。
- 标签后面没有文字会被忽略，导出时会打印警告。
- 字符串、数字列表里的紧凑元素不显示提示文字。

## 模板需要配合的地方

编辑器把这些值都当作字符串保存，所以部分控件要求模板用特定方式输出。

> **关于 `textarea` 与换行：** 编辑器会把换行保存在值里，但 HTML 会把换行折叠成空格。输出该值的元素需要加 `white-space: pre-line`（Tailwind 写法为 `whitespace-pre-line`，要带上 Site 前缀，例如 `mkl:whitespace-pre-line`），否则多行文本会显示成一行。例如在 `style.css` 里：`.mkl-parallax__body { white-space: pre-line; }`。

> **关于 `html`：** 编辑器把 HTML 以字符串保存，模板需要把它当作标记输出，例如 `<div dangerouslySetInnerHTML={{ __html: body }} />`，否则会被当作文本转义。

> **关于 `icon`：** 属性把 SVG 代码当作字符串保存，模板需要把它当作标记输出，例如 `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`。如果希望图标跟随文字颜色，SVG 里用 `fill="currentColor"`（或 `stroke="currentColor"`）。在 WordPress 中，预览块是把 SVG 当作图片画出来的，所以始终显示为黑色，并且不会执行脚本。只粘贴来源可信的 SVG，因为它会原样输出到页面里。

> **关于 `video`：** 属性只保存 URL，模板里需要自己用 `<video>` 元素输出；如果视频需要封面图，再单独用一个 `@control image` 的 prop。

## 视觉内容编辑器（HTML 编辑器）

HTML 编辑器让你在浏览器里直接修改每个页面上组件的文字、图片等 prop 值，并把结果保存为独立的 HTML 文件，不会改动 Site 的源码。

```bash
npm run mkl -- export:html-ed my-site
```

- 命令会先执行一次正常构建，保证编辑器与当前源码一致。加上 `--no-build` 可以沿用已有的 `dist/`：`npm run mkl -- export:html-ed my-site --no-build`。
- 目前仅支持导出**单个 Site**，不支持 `all`。
- 编辑器输出到该 Site 的 `dist/html-editor` 目录。
- `image`、`video` 控件上传的文件默认会嵌入页面。在基于 Chromium 的浏览器里，可以一次性连接 Site 的 `dist/` 文件夹，之后上传的文件会保存到 `dist/assets/uploads/`。构建会清空 `dist/`，如果这些文件需要在重新构建后保留，请复制到 Site 的 `public/` 目录。
- 修改了组件或 prop 标签后，需要重新运行导出命令。

---

[🏠 返回项目主文档](../../README.zh-CN.md#table-of-contents)
