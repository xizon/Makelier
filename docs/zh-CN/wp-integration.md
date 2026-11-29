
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

`string` 类型本身无法表达"这是一张图片"，所以默认是普通文本框。如果想换成其他控件，在 prop 的 JSDoc 注释里加一个 `@makelier` 标签：

```tsx
type ParallaxProps = {
    /** @makelier image */
    image?: string;
    imageAlt?: string;
    title?: string;
};
```

| 标签 | 编辑器控件 |
| :--- | :--- |
| *（不写）* | 文本框 |
| `@makelier string` | 强制为普通文本框，即使名称以 `image`、`src`、`color` 结尾（关闭下面提到的按名称猜测） |
| `@makelier image` | 媒体库上传 + 预览（属性保存图片 URL） |
| `@makelier color` | 颜色选择器 |
| `@makelier textarea` | 多行文本 |
| `@makelier html` | 富文本编辑器（见下方说明） |

- 标签只对 `string` 类型的 prop 生效。标在 `string[]` 上时，作用于每一个元素；对象和数组元素内部的 prop 同样适用。
- 其他类型（数字、布尔、字面量联合、对象数组等）由类型自动推断，不需要标签。
- 没写标签的 prop 保持文本框；但名称以 `image`、`img`、`photo`、`picture`、`thumbnail`、`poster`、`avatar`、`src` 或 `color` 结尾的，仍会得到图片或颜色控件。这是为兼容旧组件保留的，新组件请显式写标签。
- 未知标签（比如拼错成 `@makelier imgae`）或标在非 string 类型上，会被忽略，导出时会打印警告。
- 标签只是普通注释，组件在页面里运行时不受任何影响。

> **关于 `textarea` 与换行：** 编辑器会把换行保存在值里，但 HTML 会把换行折叠成空格。输出该值的元素需要加 `white-space: pre-line`（Tailwind 写法为 `whitespace-pre-line`，要带上 Site 前缀，例如 `mkl:whitespace-pre-line`），否则多行文本会显示成一行。例如在 `style.css` 里：`.mkl-parallax__body { white-space: pre-line; }`。

> **关于 `html`：** 编辑器把 HTML 以字符串保存，模板需要把它当作标记输出，例如 `<div dangerouslySetInnerHTML={{ __html: body }} />`，否则会被当作文本转义。

## 13.4 常见问题

<details>
<summary>👉 [点击展开]</summary>

- 每次只能导出一个 Site。如需导出多个 Site，请分别执行命令。
- 修改组件后，需要重新执行导出命令，并重新安装或覆盖 WordPress 中的插件，改动才会生效。

</details>


---


[🏠 返回项目主文档](../../README.zh-CN.md#table-of-contents)
