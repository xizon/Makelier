# 14. WordPress 主题

`npm run mkl -- export:wp-theme [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

这是一种采用“区块主题”（Block Theme）架构的主题（类似于 Twenty Twenty-F​​ive，包含 `style.css`、`theme.json`、`templates/`、`parts/`、`patterns/`、`functions.php`、`readme.txt` 和 `screenshot.png`），其页面内容通过 WordPress 的 **Customizer 面板** 进行编辑。

## 数据流

在运行时，PHP 会读取 `data/project.json`，并为每个页面注册一个“面板”（panel），为每个区块实例注册一个“小节”（section），并为每个属性注册一个“设置”（setting，命名格式为 `mkl_x[page][block][attr]`）以及相应的“控件”（control）。渲染流程如下：

* **定制器预览 (Customizer preview)** – PHP 输出已导出的页面。`assets/js/customizer-preview.js` 会利用该页面自身的模板（通过 HTML 编辑器的 `rerenderBlock()` 方法）重新渲染发生变更的区块，并保存一份页面渲染后的快照。
* **发布 (Publish)** – 快照被发送至面板（通过 `makelier-snapshot` 消息），并与相关属性一同存储（存储在选项 `<prefix>_html__<slug>` 中，该选项不会被自动加载）。
* **前端 (Front end)** – PHP 输出该快照（若未进行任何编辑，或快照属于旧版本导出数据，则输出原始导出的页面）。

## 页面与"文章页"

启用主题时，会为每个导出页面创建一个同 slug 的 WordPress 页面，并把导出的首页设为静态首页。同时会创建一个
**Blog** 页面，并把它设为**文章页**（设置 > 阅读），让博客有自己的 URL。slug 为 `blog`；如果已有导出页面
占用，则依次使用 `posts`、`news`、`articles` 中第一个未被占用的。已存在的页面不会被修改，你自己设置的文章页也会保留。

## 多语言

主题以英文编写，所有可见文字都是 `__( 'text', '<slug>' )`，并按 WordPress 主题手册的做法，用
`load_theme_textdomain()` 指向主题的 `languages/` 目录（`Domain Path: /languages`）。默认不内置任何语言。

翻译方法：把 `languages/<slug>.pot` 复制为 `languages/<locale>.po`（如 `zh_CN.po`），用 Poedit 或 Loco Translate
翻译，并在同目录保存 `<locale>.mo`。`.pot` 每次导出时根据主题的 PHP 文件自动生成。

## `data/pages/<slug>.html`

导出的页面内容使用 Makelier 自带的 HTML 格式化器（与 Site 构建相同）格式化，便于阅读和 diff。
如需关闭，在 `makelier.config.ts` 中设置 `build.html.beautify: false`。

## 模板与模板部件（data-slot）

带 `data-slot` 的页面（文章页、归档页、404、页头页脚等）会被编译为 `templates/` 和 `parts/`；页面范例和路由表（哪个文件夹对应哪个模板）见 [WordPress Slot](./slots-wp.md)，
全部 slot 和参数见 [Slot](./slots.md)。

你没有写的页面会使用主题自带的默认模板（`templates/index.html`、`single`、`archive`、`page`、`search`、`404`，以及 `header` / `footer` 部件），所以主题始终是完整的。

同一套引擎也可以导出 Shopify 主题：[Shopify 主题](./shopify-theme.md)。
