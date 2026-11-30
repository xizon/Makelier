
# 13. 在 WordPress 中使用 Block

[🏠 返回项目主文档](../../README.zh-CN.md#table-of-contents)


Site 里的组件可以导出为 WordPress Gutenberg 插件，在区块编辑器中以 Block 的形式使用。

> 目前仅支持导出**单个 Site**，不支持 `all`。


## 13.1 通过命令导出（推荐）

> 导出的包会放到 `dist-wp` 目录中.

指定 Site：
```bash
npm run export:wp -- my-site
```

## 13.2 在 WordPress 中使用

1. 运行上面的导出命令，生成该 Site 的 Gutenberg 插件。
2. 将生成的插件安装到 WordPress（在后台「插件 → 安装插件 → 上传插件」中上传，或直接放入 `wp-content/plugins/` 目录）。
3. 在「插件」页面启用该插件。
4. 编辑文章或页面，在区块编辑器中点击「+」，搜索组件名称，即可插入对应的 Block。

## 13.3 属性与编辑器控件

组件 `Template` 的每个 prop 都会成为 Block 的一个属性，侧边栏里的控件由 prop 的 TypeScript 类型决定：

| TypeScript 类型 | 编辑器控件 |
| :--- | :--- |
| `string` | 文本框 |
| `number` | 数字框 |
| `boolean` | 开关 |
| 字面量联合（`'sm' \| 'lg'`） | 下拉选择 |
| 数组、对象 | 可增删的条目 / 分组字段 |
| `children` | 富文本编辑器 |

TypeScript 类型无法表达所有信息：`string` 说不出"这是一张图片"，`number` 也说不出"有取值范围"。如果想换成其他控件，在 prop 的 JSDoc 注释里加一个 `@type` 标签：

```tsx
type ParallaxProps = {
    /** @type image */
    image?: string;
    imageAlt?: string;

    /** @type range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

写法是 `/** @type <标签> [key=value ...] */`。`@type` 同时也是 TypeScript 自带的类型标注标签（如 `@type {string}`）；Makelier 只读取后面跟着下列标签名的 `@type`，用花括号写的类型会被忽略。旧写法 `@makelier <标签>` 仍然可用。

| 标签 | 适用于 | 编辑器控件 |
| :--- | :--- | :--- |
| *（不写）* | 任意 | 该类型的默认控件，见上表 |
| `@type string` | `string` | 强制为普通文本框，即使名称以 `image`、`src`、`color` 结尾（关闭下面提到的按名称猜测） |
| `@type image` | `string` | 媒体库上传 + 预览（属性保存图片 URL） |
| `@type video` | `string` | 媒体库上传视频，带小预览（属性保存视频 URL） |
| `@type icon` | `string` | 图标，粘贴 SVG 代码：单行文本域（可横向滚动，拖动右下角可放大），旁边有预览块 |
| `@type color` | `string` | 圆形色块 + 取色器，另有文本框 |
| `@type textarea` | `string` | 多行文本 |
| `@type html` | `string` | 富文本编辑器（见下方说明） |
| `@type number` | `number` | 数字框，可选参数 `min`、`max`、`step` |
| `@type range` | `number` | 滑块 + 数字输入框。`min` 和 `max` 必填，`step` 可选 |
| `@type radio` | 字面量联合 | 单选按钮，代替下拉选择 |
| `@type checkbox` | `boolean` | 复选框，代替开关 |

- 注释要单独写一行，紧挨在 prop 上方。和前一个 `{` 或 `;` 写在同一行的注释不会被识别。
- 标签作用于它所在的 prop。标在数组（`string[]`、`number[]` 等）上时，作用于每一个元素；对象和数组元素内部的 prop 同样适用。
- 参数写成 `key=value`，用空格分隔：`@type number min=1 max=12`。标签后面的其他文字会被当作说明忽略。只有 `number` 和 `range` 有参数（`min`、`max`、`step`）。
- `step` 默认是 1，所以小数范围需要写：`@type range min=0 max=1 step=0.01`。
- `radio` 适合选项少而且文字短的情况，选项很多时下拉更好用。`checkbox` 只是外观不同：当标签读起来是一个"选择"（如"在新标签页打开"）时用它，普通的开/关设置继续用开关。
- 未知标签（比如拼错成 `@type imgae`）、标在类型不匹配的 prop 上、`range` 缺少 `min` / `max`、参数无法使用，这些都会被忽略，导出时会打印警告。
- 没写标签的 prop 使用其类型的默认控件；但名称以 `image`、`img`、`photo`、`picture`、`thumbnail`、`poster`、`avatar`、`src` 或 `color` 结尾的 `string`，仍会得到图片或颜色控件。这是为兼容旧组件保留的，新组件请显式写标签。
- 标签只是普通注释，组件在页面里运行时不受任何影响。

### 标题与提示文字

侧边栏里的标题默认由 prop 名称生成（`heroImage` 变成 "Hero Image"）。再有两个标签可以改变编辑器里显示的内容，它们适用于任何 prop，有没有 `@type` 都可以：

| 标签 | 作用 |
| :--- | :--- |
| `@label 文字` | 替换由 prop 名称生成的标题。数组和对象则是其侧边栏面板的标题。只取第一行 |
| `@help 文字` | 显示在控件下方的提示文字（数组和对象显示在列表上方）。可以写成多行 |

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

- 也可以和控件标签写在同一行：`/** @type image  @label Select Your Image */`。
- 注释开头的描述文字（`/** Notice title. */`）是写给开发者看的，不会被当作标题或提示。
- 标签后面没有文字会被忽略，导出时会打印警告。
- 字符串、数字列表里的紧凑元素不显示提示文字。

> **关于 `textarea` 与换行：** 编辑器会把换行保存在值里，但 HTML 会把换行折叠成空格。输出该值的元素需要加 `white-space: pre-line`（Tailwind 写法为 `whitespace-pre-line`，要带上 Site 前缀，例如 `mkl:whitespace-pre-line`），否则多行文本会显示成一行。例如在 `style.css` 里：`.mkl-parallax__body { white-space: pre-line; }`。

> **关于 `html`：** 编辑器把 HTML 以字符串保存，模板需要把它当作标记输出，例如 `<div dangerouslySetInnerHTML={{ __html: body }} />`，否则会被当作文本转义。

> **关于 `icon`：** 属性把 SVG 代码当作字符串保存，模板需要把它当作标记输出，例如 `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`。如果希望图标跟随文字颜色，SVG 里用 `fill="currentColor"`（或 `stroke="currentColor"`）。预览块是把 SVG 当作图片画出来的，所以始终显示为黑色，并且不会执行脚本。只粘贴来源可信的 SVG，因为它会原样输出到页面里。

> **关于 `video`：** 属性只保存 URL，模板里需要自己用 `<video>` 元素输出；如果视频需要封面图，再单独用一个 `@type image` 的 prop。

## 13.4 常见问题

<details>
<summary>👉 [点击展开]</summary>

- 每次只能导出一个 Site。如需导出多个 Site，请分别执行命令。
- 修改组件后，需要重新执行导出命令，并重新安装或覆盖 WordPress 中的插件，改动才会生效。

</details>


---


[🏠 返回项目主文档](../../README.zh-CN.md#table-of-contents)
