# Makelier

<p align="center">
  <a href="https://github.com/xizon/Makelier">
      <img src="./docs/images/brand.svg"  alt="Makelier"  width="450" >
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.3.5 alpha-green?style=flat-square" alt="Version" />
</p>


<p align="center">
  🇺🇸 <a href="./README.md">English</a> &nbsp;|&nbsp; 🇨🇳 <b>简体中文</b> &nbsp;/&nbsp; <a href="./README.zh-Hant.md">繁體中文</a>
</p>



**使用原生 Web 技术构建可由 AI 持续迭代的 HTML 网站，并将组件一键转换为可交付的 WordPress 区块或主题。**

AI 可以在几秒钟内生成一个网站，但真正的挑战在于如何让它保持可维护性。Makelier 将 HTML、CSS 和 JavaScript 组织成结构清晰的源文件，让 AI 生成的网站能够持续迭代，而不必每次都从头开始。

<!-- TODO: 替换为工作区和 AI Agent 的截图或 GIF -->
![code cards](./docs/images/makelier-preview.gif)

## 为什么选择 Makelier

- **原生技术，无框架运行时。** 使用 **Template**（TSX，负责 HTML 结构）、**Controller**（TypeScript，负责交互逻辑）和 **Style**（Tailwind / 原生 CSS）进行开发。构建后输出独立的 HTML 页面和资源文件，无需 React 或 Vue 运行时。TSX 仅在构建阶段作为模板语法使用。
- **专为 AI 辅助迭代而设计。** 每个组件都有清晰的结构（模板、控制器、样式），帮助内置 AI Agent 以及 Cursor、Codex、Antigravity 和 Claude Code 等外部工具进行有针对性的修改，并维护现有代码。
- **不止于网站交付。** 通过一条命令，即可将可复用组件导出为 WordPress Block Plugin，或 React 应用。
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

## 适用人群

**如果你符合以下情况，Makelier 可能适合你：**

- 使用 AI 构建 HTML 静态网站，并希望获得易于定制、扩展以及集成到其他系统中的代码
- 偏好原生 HTML/CSS/JS，而不是依赖前端框架运行时
- 为客户开发网站，或构建可复用的 WordPress 区块或主题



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
- [14. Makelier 配置](./docs/zh-CN/sys-configuration.md)
- [15. 浏览器与设备兼容性](#15-浏览器与设备兼容性)
- [16. 参与贡献](#16-参与贡献)
- [17. 开发环境](#17-开发环境)
- [18. 支持与感谢](#18-支持与感谢)
- [19. 许可证](#19-许可证)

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

> 项目包含一个名为 `product-elegant` 的示例。目录名称、`site.json` 中的 `name` 和 `package.json` 中的 `name` 必须保持一致。

| 任务 | 命令 |
|---|---|
| 开发指定 Site | `npm run dev -- my-site` |
| 构建指定 Site | `npm run build -- my-site` |
| 预览指定 Site | `npm run preview -- my-site` |
| 检查 TypeScript | `npm run typecheck` |
| 导出 React 应用 | `npm run export:react -- my-site` |
| 导出 WordPress 插件 | `npm run export:wp-blocks -- my-site` |
| 导出 HTML 编辑器 | `npm run export:html-ed -- my-site` |
| 构建所有 Site | `npm run build -- all` |
| 为所有 Site 导出 React 应用 | `npm run export:react -- all` |

**注意事项**

- 每个 Site 的构建产物都会输出到各自的 `dist/` 目录。
- `dev` 和 `preview` 每次仅支持运行一个 Site，不支持 `all`。
- 两者默认使用 3000 端口，不要同时运行。
- `export:wp-blocks` 每次仅支持一个 Site（不支持 `all`），插件输出到 `dist-wp`。详见 [13. 在 WordPress 中使用 Block](./docs/zh-CN/wp-integration.md)。
- `export:html-ed` 会先构建该 Site（加 `--no-build` 可沿用已有的 `dist/`），每次仅支持一个 Site（不支持 `all`），编辑器输出到 `dist/html-editor`。详见 [属性与编辑器控件](./docs/zh-CN/editor-controls.md)。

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
## [14. Makelier 配置](./docs/zh-CN/sys-configuration.md)



## 15. 浏览器与设备兼容性

### 15.1 桌面端浏览器

| 浏览器 | 最低版本 |
| ----- | ----- |
| **Google Chrome** | **v112+** |
| **Microsoft Edge** | **v112+** |
| **Apple Safari** | **v16.5+** |
| **Mozilla Firefox** | **v117+** |
| **Internet Explorer** | ❌ **Not supported** |

### 15.2 移动操作系统与设备

| 操作系统/设备 | 浏览器 | 最低 OS 版本 |
| ----- | ----- | ----- |
| **iPhone / iPad** | **iOS Safari** / WebKit | **iOS 16.0.3+** |
| **Android phones / tablets** | **Chrome for Android** | **Android 10+** |


## 16. 参与贡献

我们欢迎开发者通过分享创作、报告问题、提出建议和完善文档等方式参与 Makelier 的建设。

### 16.1 分享你的创作

我们欢迎社区开发者创建并分享自己的 Site！

如果你希望将自己的创作贡献给 Makelier，可以针对新站点（`sites/{your-site-name}/`）提交 Pull Request。

请按照下方的贡献工作流进行操作。

### 16.2 报告问题与提出建议

如果你在使用过程中遇到问题，或者对项目有任何想法和建议，欢迎通过 GitHub Issues 与我们交流。

- **Bug 报告**：描述遇到的问题、复现步骤以及预期结果。
- **功能建议**：提出你希望增加的功能或改进方向。
- **其他反馈**：分享使用体验、发现的问题或任何有价值的想法。

### 16.3 贡献工作流

1. Fork 并 Clone 项目仓库。
2. 安装依赖：`npm install`
3. 根据贡献类型进行相应的开发或修改。
4. 在本地进行测试，确保修改符合预期。
5. 提交 Pull Request，并清晰描述本次修改的内容和目的。

### 16.4 PR 检查清单

**通用检查清单（适用于所有 PR）**

- [ ] 修改内容符合项目定位和发展方向。
- [ ] 代码遵循现有的项目结构和编码规范。
- [ ] 构建和类型检查通过（适用时）。
- [ ] 不包含无关修改或不必要的生成文件。
- [ ] PR 描述清晰说明了修改内容和目的。

**Site PR 专属检查清单**

- [ ] 所有变更严格限制在 `sites/{your-site-name}/` 目录内。
- [ ] 目录名称使用 kebab-case，并与 `site.json` 和 `package.json` 中的 `name` 保持一致。
- [ ] Site 构建和类型检查均通过。
- [ ] 所有依赖均声明在对应 Site 的 `package.json` 中。
- [ ] 不提交生成文件（`dist/`、`index.json` 文件、`tsconfig.json`）。


## 17. 开发环境

- [Tailwind CSS](https://tailwindcss.com/) **4.x.x+**
- [Vite](https://vite.dev/) **8.x.x+**
- [TypeScript](https://www.typescriptlang.org/) **7.x.x+**
- [Preact](https://preactjs.com/) **11.x.x+** （不包含在最终产物或浏览器运行时中。）


## 18. 支持与感谢

Makelier 是一个开源项目，致力于将纯静态创意交互网站的开发流程工程化，让网站模板的创建、定制、复用、分享与交付变得更加简单高效，让静态网站开发回归创作本身。

我们希望通过工具化、工程化的开发方式，减少繁琐的开发流程，让开发者回归前端创作本身，专注于界面设计与交互体验，享受纯粹的创造乐趣。

如果你觉得这个项目对你有所帮助，你的支持将是我们持续改进与发展的动力！

感谢！

**感谢你对 Makelier 的关注与支持！**

## 19. 许可证

Licensed under the [MIT](https://opensource.org/licenses/MIT).

