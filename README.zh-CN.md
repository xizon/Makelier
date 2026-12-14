# Makelier

<p align="center">
  <a href="https://github.com/xizon/Makelier">
      <img src="./docs/images/brand.svg"  alt="Makelier"  width="450" >
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.4.16 alpha-green?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/node-%3E%3D22.12.0-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/WordPress-Blocks_%26_Theme-21759B?style=flat-square&logo=wordpress&logoColor=white" alt="WordPress Blocks and Theme" />
  <img src="https://img.shields.io/badge/AI_Agent-ready-8A2BE2?style=flat-square" alt="AI Agent ready" />
</p>


<p align="center">
   <a href="./README.md">English</a> &nbsp;|&nbsp; <b>简体中文</b>
</p>



**使用原生 Web 技术构建易于维护且可通过 AI 进行迭代的 HTML 网站。可一键导出 WordPress 区块/主题与 Shopify 主题。**

AI 可以在几秒钟内生成一个网站，但真正的挑战在于如何让它保持可维护性。Makelier 将 HTML、CSS 和 JavaScript 组织成结构清晰的源文件，让 AI 生成的网站能够持续迭代，而不必每次都从头开始。

<!-- TODO: 替换为工作区和 AI Agent 的截图或 GIF -->
![code cards](./docs/images/makelier-preview.gif)

## 为什么选择 Makelier

- **原生技术，无框架运行时。** 使用 **Template**（TSX，负责 HTML 结构）、**Controller**（TypeScript，负责交互逻辑）和 **Style**（Tailwind / 原生 CSS）进行开发。构建后输出独立的 HTML 页面和资源文件，无需 React 或 Vue 运行时。TSX 仅在构建阶段作为模板语法使用。
- **专为 AI 辅助迭代而设计。** 每个组件都有清晰的结构（模板、控制器、样式），帮助内置 AI Agent 以及 Cursor、Codex、Antigravity 和 Claude Code 等外部工具进行有针对性的修改，并维护现有代码。
- **不止于网站交付。** 通过一条命令，即可将页面与可复用组件导出为 WordPress 区块插件/主题、Shopify 主题，或 React 应用。
- **项目由你掌控。** 所有文件均保存在本地，您可以构建整洁且易于维护的 HTML 页面及静态资源，既可用于各类托管平台，也可集成到 PHP、Java、Next.js 或 WordPress 等环境中。

## 工作原理

一个 **Project（项目）** 包含一个或多个 **Site（站点）**。每个 Site 都是一个独立的开发沙箱，拥有自己的页面、组件、样式和构建输出。每个 Site 都可以构建为一个独立的 **Website（网站）**。在需要时，不同 Site 之间也可以共享组件和静态资源。

| 术语 | 说明 |
|---|---|
| **Project（项目）** | 包含一个或多个 Site 的工作区 |
| **Site（站点）** | 拥有独立源文件和配置的网站项目 |
| **Page / Component（页面 / 组件）** | Site 内的页面或可复用 UI 单元 |
| **Website（网站）** | Site 构建生成的、可直接部署的网站 |
| **Template（模板）** | 已发布的 Site，可通过 `npx makelier add` 下载 |

## AI Agent

Makelier 内置 AI Agent，可读取组件和页面索引，在你的 Site 中创建和修改代码。

### 模型支持

- **云端模型：** 使用你自己的 API Key 连接受支持的 AI 服务提供商。
- **本地模型：** 通过兼容的本地推理服务连接本地部署的模型，例如 Ollama。

### 隐私与配置

- **自带 API Key（Bring Your Own API Key）：** 为云端模型配置你自己的 API Key。
- **本地执行：** Agent 在你的本地开发环境中运行。
- **数据传输：** 使用云端模型时，请求中的提示词和相关项目上下文会发送到所配置的模型服务提供商。使用本地模型时，请求由本地推理服务处理，不会发送给云端模型服务提供商。


## 功能特性

**开发**

- 通过 CLI 命令创建 Site、组件和页面
- 自动挂载组件，并在浏览器中实时预览
- 兼容 GSAP、Three.js、anime.js、jQuery 等 JavaScript 库
- 每个 Site 使用独立的 Tailwind 前缀实现样式隔离，同时支持跨 Site 共享组件和静态资源
- 支持 Site 级别和页面级别的 SEO 设置，自动生成 meta 和 Open Graph 标签

**构建与交付**

- 视觉内容编辑器：直接在浏览器中自定义文本和图片，并将修改后的内容导出为独立 HTML 文件，不会影响原始 Site 源码
- 每个 Site 独立构建，并支持配置图片优化
- 导出 WordPress Block Plugin，可用于客户项目或商业分发
- 导出 WordPress 主题，并支持各页面的自定义面板
- 导出 Shopify 主题，原生适配可视化编辑器与独立站上线
- 导出 React 应用，方便在 React 项目中复用组件
- 输出独立 HTML，可部署到 CDN、Nginx 或任何静态托管平台

<!-- TODO: 添加一个真实的 WordPress 区块导出示例 -->



## 目录

- [1. 快速开始](#1-快速开始)
- [2. 系统架构](./docs/zh-CN/system-architecture.md)
- [3. 配置站点信息](./docs/zh-CN/site-configuration.md)
- [4. 使用 AI Agent](./docs/zh-CN/ai-agents.md)
- [5. 下载网站模板](./docs/zh-CN/website-templates.md)
- [6. 新建 Site](./docs/zh-CN/creating-a-site.md)
- [7. 新增组件](./docs/zh-CN/adding-components.md)
- [8. 新增页面](./docs/zh-CN/adding-pages.md)
- [9. 管理全局样式](./docs/zh-CN/global-styles.md)
- [10. 自定义 HTML 页面模板](./docs/zh-CN/custom-html-template.md)
- [11. 跨 Site 资源复用](./docs/zh-CN/cross-site-reuse.md)
- [12. 在 React 项目中使用组件](./docs/zh-CN/react-integration.md)
- [13. 在 WordPress 中使用 Block](./docs/zh-CN/wp-integration.md)
- [14. 应用于 WordPress 主题](./docs/zh-CN/wp-theme.md)
- [15. 应用于 Shopify 主题](./docs/zh-CN/shopify-theme.md)
- [16. Makelier 配置](./docs/zh-CN/sys-configuration.md)
- [17. 浏览器与设备兼容性](#17-浏览器与设备兼容性)
- [18. 参与贡献](#18-参与贡献)
- [19. 插件](#19-插件)
- [20. 开发环境](#20-开发环境)
- [21. 支持与感谢](#21-支持与感谢)
- [22. 许可证](#22-许可证)

## 1. 快速开始

环境要求：Node.js 22.12.0+

> **只需要关注 `sites/`**
> 克隆项目并安装依赖后，日常开发只发生在 `sites/` 目录：在自己的 Site 里编写组件、页面、样式和静态资源即可。


如果你只想使用现成的网站模板，也可以下载已发布的 Site：

```bash
npx makelier list
npx makelier add product-elegant
```

在 [Makelier 模板市场](https://makelier.com/) 浏览模板和在线预览。

### 1.1 安装与配置

```bash
npm install
npm run build
npm run dev     # http://localhost:3000
```

首次使用时，运行 `npm run build`，生成 TypeScript 配置以及 AI Agent 所需的组件和页面索引。

> 首次运行 `dev` 之前，请先执行 `npm run build`，以生成 AI Agent 所需的 TypeScript 配置和组件、页面索引。

### 1.2 CLI 命令（开发与构建）

所有 Site 都位于 `sites/` 目录中，每个子目录代表一个独立的网站项目。

> 目录名称、`site.json` 中的 `name` 和 `package.json` 中的 `name` 必须保持一致。

| 任务 | 命令 |
|---|---|
| 调试 Site | `npm run dev -- my-site` |
| 构建 Site | `npm run build -- my-site` # 指定 Site <br>`npm run build -- all` # 所有 Site |
| 预览指定 Site | `npm run preview -- my-site` |
| 检查 TypeScript | `npm run typecheck` |
| 导出 React 应用 | `npm run mkl -- export:react my-site` # 指定 Site <br>`npm run mkl -- export:react all` # 所有 Site<blockquote>导出目录： `dist-react/` </blockquote>|
| 导出 WordPress 插件 | `npm run mkl -- export:wp-blocks my-site` <blockquote>导出目录： `dist-wp-blocks/` </blockquote>|
| 导出 WordPress 主题 | `npm run mkl -- export:wp-theme my-site` <blockquote>导出目录： `dist-wp-theme/` </blockquote> |
| 导出 HTML 自定义面板 | `npm run mkl -- export:html-ed my-site`<blockquote>导出目录： `dist/html-editor/` </blockquote> |



### 1.3 CLI 命令（快速创建）

| 任务 | 命令 |
|---|---|
| 创建 Site | `npm run create:site -- my-site` |
| 创建组件 | `npm run create:component -- "Hero" --site my-site` |
| 创建页面 | `npm run create:page -- "Pricing" --site my-site` |

所有创建命令均支持可选的 `--prefix` 参数：

```bash
npm run create:site -- my-site --prefix myprefix
npm run create:component -- "Hero" --site my-site --prefix myprefix
npm run create:page -- "Pricing" --site my-site --prefix myprefix
```



### 1.4 工作流

![Architecture](./docs/images/architecture.zh-CN.svg)

### 1.5 Site 开发工作目录

```sh
Makelier/
│   ...
└── sites/
    ├── site-a/
    │   ├── src/
    │   │   ├── pages/              # 网站页面
    │   │   ├── components/         # 可复用 UI 组件
    │   │   └── styles/             # 全局样式
    │   │
    │   ├── public/                 # 静态资源
    │   └── dist/                   # 构建输出的网站
    │
    ├── site-b/
    └── site-c/
```


## [2. 系统架构](./docs/zh-CN/system-architecture.md)
## [3. 配置站点信息](./docs/zh-CN/site-configuration.md)
## [4. 使用 AI Agent](./docs/zh-CN/ai-agents.md)
## [5. 下载网站模板](./docs/zh-CN/website-templates.md)
## [6. 新建 Site](./docs/zh-CN/creating-a-site.md)
## [7. 新增组件](./docs/zh-CN/adding-components.md)
## [8. 新增页面](./docs/zh-CN/adding-pages.md)
## [9. 管理全局样式](./docs/zh-CN/global-styles.md)
## [10. 自定义 HTML 页面模板](./docs/zh-CN/custom-html-template.md)
## [11. 跨 Site 资源复用](./docs/zh-CN/cross-site-reuse.md)
## [12. 在 React 项目中使用组件](./docs/zh-CN/react-integration.md)
## [13. 在 WordPress 中使用 Block](./docs/zh-CN/wp-integration.md)
## [14. 应用于 WordPress 主题](./docs/zh-CN/wp-theme.md)
## [15. 应用于 Shopify 主题](./docs/zh-CN/shopify-theme.md)
## [16. Makelier 配置](./docs/zh-CN/sys-configuration.md)



## 17. 浏览器与设备兼容性

### 17.1 桌面端浏览器

| 浏览器 | 最低版本 |
| ----- | ----- |
| **Google Chrome** | **v112+** |
| **Microsoft Edge** | **v112+** |
| **Apple Safari** | **v16.5+** |
| **Mozilla Firefox** | **v117+** |
| **Internet Explorer** | ❌ **Not supported** |

### 17.2 移动操作系统与设备

| 操作系统/设备 | 浏览器 | 最低 OS 版本 |
| ----- | ----- | ----- |
| **iPhone / iPad** | **iOS Safari** / WebKit | **iOS 16.0.3+** |
| **Android phones / tablets** | **Chrome for Android** | **Android 10+** |


## 18. 参与贡献

**分享你的创作**

我们欢迎社区开发者创建并分享自己的 Site！如果你希望贡献自己的创作，请提交 Pull Request 新增一个 Site（`sites/{your-site-name}/`）。

1. Fork 并 Clone 项目仓库，然后执行 `npm install`。
2. 创建你的 Site，并在本地测试。
3. 提交 Pull Request，并清晰描述这个 Site。

**Site PR 检查清单**

- [ ] 所有变更严格限制在 `sites/{your-site-name}/` 目录内。
- [ ] 目录名称使用 kebab-case，并与 `site.json` 和 `package.json` 中的 `name` 保持一致。
- [ ] Site 构建和类型检查均通过。
- [ ] 所有依赖均声明在对应 Site 的 `package.json` 中。
- [ ] 不提交生成文件（`dist/`、`index.json` 文件、`tsconfig.json`）。

## 19. 插件

把一个文件夹放进 `plugins/`，即可添加你自己的 `mkl` 命令（例如自定义导出器）。详见 [插件手册](./docs/zh-CN/plugins.md)。


## 20. 开发环境

- [Tailwind CSS](https://tailwindcss.com/) **4.x.x+**
- [Vite](https://vite.dev/) **8.x.x+**
- [TypeScript](https://www.typescriptlang.org/) **7.x.x+**
- [Preact](https://preactjs.com/) **11.x.x+** （不包含在最终产物或浏览器运行时中。）


## 21. 支持与感谢

Makelier 是一个开源项目，致力于将纯静态创意交互网站的开发流程工程化，让网站模板的创建、定制、复用、分享与交付变得更加简单高效，让静态网站开发回归创作本身。

我们希望通过工具化、工程化的开发方式，减少繁琐的开发流程，让开发者回归前端创作本身，专注于界面设计与交互体验，享受纯粹的创造乐趣。

如果你觉得这个项目对你有所帮助，你的支持将是我们持续改进与发展的动力！

感谢！

**感谢你对 Makelier 的关注与支持！**

## 22. 许可证

Licensed under the [MIT](https://opensource.org/licenses/MIT).

