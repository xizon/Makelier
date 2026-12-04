# \[补充\] WordPress 主题

`npm run export:wp-theme -- [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

这是一种采用“区块主题”（Block Theme）架构的主题（类似于 Twenty Twenty-F​​ive，包含 `style.css`、`theme.json`、`templates/`、`parts/`、`patterns/`、`functions.php`、`readme.txt` 和 `screenshot.png`），其页面内容通过 WordPress 的 **Customizer 面板** 进行编辑。

## 数据流

在运行时，PHP 会读取 `data/project.json`，并为每个页面注册一个“面板”（panel），为每个区块实例注册一个“小节”（section），并为每个属性注册一个“设置”（setting，命名格式为 `mkl_x[page][block][attr]`）以及相应的“控件”（control）。渲染流程如下：

* **定制器预览 (Customizer preview)** – PHP 输出已导出的页面。`assets/js/customizer-preview.js` 会利用该页面自身的模板（通过 HTML 编辑器的 `rerenderBlock()` 方法）重新渲染发生变更的区块，并保存一份页面渲染后的快照。
* **发布 (Publish)** – 快照被发送至面板（通过 `makelier-snapshot` 消息），并与相关属性一同存储（存储在选项 `<prefix>_html__<slug>` 中，该选项不会被自动加载）。
* **前端 (Front end)** – PHP 输出该快照（若未进行任何编辑，或快照属于旧版本导出数据，则输出原始导出的页面）。
