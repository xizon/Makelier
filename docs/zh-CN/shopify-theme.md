# 15. Shopify 主题

`npm run mkl -- export:shopify-theme [site] [--no-build] [--check]` 把一个 Site 导出为 Shopify
Online Store 2.0 主题，输出到 `sites/<site>/dist-shopify-theme/<slug>/`。

它和 WordPress 导出用同一套语义化 HTML 引擎：带 `data-slot` 的页面会被编译，这里编译成 Liquid。本页讲导出本身：
会得到什么、怎么试用、怎么在主题编辑器里修改。

| 想了解 | 去哪里看 |
|---|---|
| `pages/` 的哪个文件夹变成哪个模板，每种页面可直接复制的标记 | [Shopify Slot](slots-shopify.md) |
| 全部 slot 和参数（与 WordPress 共用的，以及仅 Shopify 的） | [Slot](slots.md) |
| WordPress 的对应说明 | [WordPress 主题](wp-theme.md) |

## 会得到什么

- `templates/*.json` 和 `sections/main-<名字>.liquid`：Site 的每个页面对应一个模板和一个 section。
- 一个**完整的主题**：Site 里没有的页面，会用默认模板补上（首页、商品、集合、购物车、博客、搜索、客户账户 ……，见 [默认模板](#默认模板)）。
- `layout/theme.liquid`（页头页脚是 section group）、`config/settings_schema.json`、`locales/en.default.json`，以及扁平的
  `assets/`（Shopify 的 assets 里不能有文件夹）。
- `README.md`：列出模板、备用模板，以及补了哪些默认模板。
- 主题**文档**（和主题文件夹并列的 `<slug>-doc/index.html`）：见 [文档](#文档)。

## 默认模板

和 WordPress 导出一样，Shopify 导出不会产出一个残缺的主题：每个标准模板，只要 Site 里没有对应的页面，就会补上默认模板，
用的是页面本来也会用的 slot（标记就是 [Shopify Slot](slots-shopify.md#3-范例可直接复制) 里每个页面的范例）。哪怕 Site 只有一个页面，也会得到：页头、页脚、
首页、商品、集合、全部集合、购物车、页面、博客、文章、搜索、404、密码页、七个客户账户页面和 `gift_card.liquid`。它们会加载你所有页面共有的 CSS 和 JS，
再加上 `assets/mkl-defaults.css`：给 `mkl-` 开头的 class 用的中性基础样式。

- Site 里有同名文件夹的页面（`pages/product`、`pages/cart` ……）就会替换默认模板。
- **首页是固定的。** 导出时一定会写入 `templates/index.json` 和 `sections/main-index.liquid`（店铺名和 `all` 集合的 8 个商品），Site 里的任何页面都不会映射到它们：`pages/index` 和 `pages/home` 和其他页面一样是页面模板，用 `/pages/<slug>?view=<slug>` 预览（见 [打开其他页面](#3-打开其他页面)）。
- 在 `site.json` 里写 `"shopify": { "defaults": false }`，只会补上主题离不开的普通页面（`page`）。
  固定首页始终会写入，所以预览不会返回 404。
- 导出主题里的 README 会列出补了哪些模板。

### 主题名

主题名（`config/settings_schema.json` 里的 `theme_name`）最多 25 个字符，超过的话 Shopify CLI 会拒绝这个主题。名字太长时会改用首字母大写的 slug
（`official` → `Official`）；也可以在 `site.json` 里写 `"shopify": { "themeName": "..." }` 自己指定（同样会截断到 25 个字符）。
主题编辑器里 section 的名字也会截断到 25 个字符。

## 文件、链接与资源

- Shopify 的 `assets/` 是扁平的，不能有子目录。`dist/` 里的文件会拍平命名（重名的文件名里带上目录），
  CSS 里的 `url()` 和 JS 里的模块路径（如 `./chunks/a.js`）会同步改写。
- 静态内容里的 `{{` 和 `{%` 会按文本输出，不会被当成 Liquid。
- 站内页面链接会变成店铺链接（`about.html` → `/pages/about`，首页 → `routes.root_url`）。
- 公共的 CSS / JS 由 `layout/theme.liquid` 在所有页面加载，其余只在需要的模板里加载。

## 主题编辑器设置（来自组件属性）

组件的 props（`string`、`textarea`、`html`、`image`、`color`，以及 `@label`、`@help`、`@control`）会变成页面所在 section 的设置，
商家可以在主题编辑器里修改。当前值作为默认值，显示该值的位置被替换为 `{{ section.settings.<id> }}`。

- 支持文本、长文本、HTML、十六进制颜色（包括 `style=""` 里的）和图片（图片选择器，构建出来的图片作为备用）。
- 数组和对象会按字段展开成一个个设置（`Items › 2 › Title`，最多 12 项）。商家可以改已有的项，但不能增加或删除。
- 数字、布尔、选项、视频、图标和站内链接保持构建时的样子：它们改变的是标记结构，或者在 Shopify 里对应别的地址。
- 在标记里找不到的值不会提供设置，避免出现改了没效果的设置。保持原样的内容会列在主题的 `README.md` 里。
- 一个页面是一个 section。设置超过 40 个时 `theme check` 会给出 `ExcessiveSettingsCount` 警告，这只是建议，编辑器可以正常使用。

## 测试主题

### 1. 只需做一次：Shopify CLI、店铺、店铺密码

- 安装 CLI：`npm i -g @shopify/cli`
- 需要一个店铺来预览。用 Shopify Partners 账号免费建一个开发店即可（在 Partner 后台的 Stores 里创建），
  记下店铺地址：`theme-test-xxxxxxxx.myshopify.com`。
- **找到（设置）店铺密码。** 开发店受密码保护，预览时会要求输入：
  1. 打开这个店铺的 Shopify Admin。
  2. 进入 **Online Store > Preferences**。
  3. 找到 **Password protection > Password**。
  4. 设置一个自己记得住的密码并保存。

### 2. 导出、登录、预览

```
npm run mkl -- export:shopify-theme <site>
shopify auth login
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme dev
```
或者

```
shopify theme dev --store theme-test-xxxxxxxx.myshopify.com
```



（站点名后面加 `--check`，会同时对结果运行 Shopify 的 `theme check`，见下文。）
导出完成后，命令行会按你的实际路径再打印一遍这些命令，以及每个备用模板的访问地址。

`shopify auth login` 会打开浏览器登录。`shopify theme dev` 会把主题作为临时开发主题上传，并打印：

```
[1] http://127.0.0.1:9292                                                       本地预览（改文件后自动刷新）
[2] https://<store>.myshopify.com/?preview_theme_id=<id>                        同一个主题在店铺上的预览，可分享
[3] https://<store>.myshopify.com/admin/themes/<id>/editor?hr=9292              主题编辑器
[4] http://127.0.0.1:9292/gift_cards/[store_id]/preview                         礼品卡预览（用不到）
```

打开 **[1]**，按提示输入店铺密码，就能看到首页（固定首页，不是 Site 里的页面），以及店铺所有标准页面（购物车、搜索、404、登录 ……）：见 [默认模板](#默认模板)。

### 3. 打开其他页面

你在 Makelier 里设计的每个页面（包括 `home` 和 `index`）都用这种方式查看。Site 里没有对应 Shopify 模板的页面（`home`、`pricing`、`privacy` 等）会导出为*备用模板* `templates/page.<名字>.json`。
Shopify 只会显示后台里存在的页面，所以：

1. 在后台进入 **Sales channels > Online Store > Pages > Add page**。
2. 标题写成模板的名字（如 `Pricing`）：Shopify 会用标题生成 handle，也就是 `pricing`。标题不同的话，也可以在页面的搜索引擎列表（Edit）里把 handle 改成 `pricing`。保存。
3. 本地访问时在地址里指定模板：
   `http://127.0.0.1:9292/pages/pricing?view=pricing`（`pages/home` 则是 `http://127.0.0.1:9292/pages/home?view=home`）

`?view=<名字>` 会让任何页面使用 `page.<名字>` 模板，所以只是查看的话不需要再设置别的。想永久生效，在这个页面的编辑页里把
**Theme template** 选成 `page.pricing`，之后直接访问 `/pages/pricing` 就可以。

后台里没有这个页面时，地址会返回 404。其他类型也一样：商品（`/products/<handle>?view=<名字>`）、集合、博客和文章，都要先在店铺里存在。

### 4. 检查文件

```
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme check
```

> `npm run mkl -- export:shopify-theme <site> --check` 会对结果运行 Shopify 的 `theme check`，有错误时退出码为 1。
需要 `npm i -D @shopify/theme-check-node`（已在 `devDependencies` 中）；没装就跳过这一步。



### 要在店铺里准备好，否则页面会是空的

- 一个菜单，handle 与 `nav menu:<handle>` 一致（默认 `main-menu`），并加几个链接；
- 一个博客和几篇文章，博客的 handle 用于 `posts blog:<handle>`；
- 商品和集合（`products collection:<handle>` 用到集合的 handle）；筛选需要先在 Search & Discovery 应用里设置；
- 页面用了 `logo` slot 时，在主题设置里上传 logo；
- 客户账户页面需要经典客户账户（Settings > Customer accounts）。


### 5. 测试主题的自定义功能

你需要上传到 Shopify 管理面板，推送主题到店铺：开发完成后，运行以下命令将本地主题作为未发布的新主题上传到后台模板库：

```
cd sites/<site>/dist-shopify-theme/<slug>
shopify theme push --unpublished
```


### 常见问题

| 现象 | 原因 |
|---|---|
| `theme_name is too long (max 25 characters)` | 已修复：名字会截断到 25 个字符（见 [默认模板](#默认模板)），重新导出即可。 |
| `http://127.0.0.1:9292` 显示 404 | 已修复：主题里现在一定有 `templates/index.json`，重新导出即可。 |
| `http://127.0.0.1:9292` 没有显示我的 `home` 页面 | 这是设计如此：首页是固定的。在后台创建 `home` 页面，然后打开 `/pages/home?view=home`。 |
| `/pages/pricing?view=pricing` 返回 404 | 后台里还没有这个页面（见第 3 步）。 |
| 页面只显示普通的标题和文字 | 地址里没有 `?view=<名字>`，而且这个页面选的是别的主题模板。 |
| 菜单是空的 | 店铺里没有这个 handle 的菜单。 |

## 文档

和 WordPress 导出一样，Shopify 导出会生成主题文档：一个样式相同的单页 HTML，位置是
`sites/<site>/dist-shopify-theme/<slug>-doc/index.html`（Bootstrap 和 highlight.js 会一起复制过去，离线也能打开）。

文档放在主题文件夹**旁边**，不在里面，因为 Shopify 主题里只允许它自己的文件夹（`assets`、`config`、`layout`、`locales`、
`sections`、`snippets`、`templates`）。把主题文件夹打成 zip 上传到店铺，文档文件夹单独随主题一起交付。

内容：简介、环境要求、安装（后台上传和 Shopify CLI）、预览（含 `?view=`）、首页、菜单、**自定义页面**（Site 的每个页面：
模板文件、预览地址，以及由组件 props 生成的主题编辑器设置）、致谢和支持。作者、邮箱和网站来自 `site.json` 的 `author`。
文案在 `core/doc/shopify/config.json`。
