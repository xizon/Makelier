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
  <b>English</b> &nbsp;|&nbsp; <a href="./README.zh-CN.md">简体中文</a>
</p>


**Build maintainable, AI-iterable HTML websites with native web technologies, and export them to WordPress blocks/themes or Shopify themes in one click.**

AI can generate a website in seconds. Keeping it maintainable is the real challenge. Makelier organizes HTML, CSS, and JavaScript into structured source files, so AI-generated sites can keep evolving without starting over.

<!-- TODO: replace with a screenshot/GIF of the workspace + AI Agent -->
![code cards](./docs/images/makelier-preview.gif)

## Why Makelier

- **Native and framework-free.** Write **Template** (TSX, HTML structure), **Controller** (TypeScript, interaction logic), and **Style** (Tailwind / native CSS). The build outputs standalone HTML pages and assets without a React or Vue runtime. TSX is used only at build time as template syntax.
- **Built for AI-assisted iteration.** Each component has a clear structure (template, controller, style), helping the built-in AI Agent and external tools like Cursor, Codex, Antigravity, and Claude Code make focused changes and maintain existing code.
- **Deliver beyond the website.** Export pages and reusable components as WordPress block plugins/themes, Shopify themes, or a React app with a single command.
- **Yours to keep.** All project files stay on your machine. Build clean, maintainable HTML pages and static assets for any hosting platform or integration into PHP, Java, Next.js, or WordPress.


## How It Works

A **Project** contains one or more **Sites**. Each Site is an independent sandbox with its own pages, components, styles, and build output. Each Site builds into a standalone **Website**., and Sites can share components and static assets when needed.

| Term | Description |
|---|---|
| **Project** | The workspace containing one or more Sites |
| **Site** | An independent website project with its own source files and configuration |
| **Page / Component** | A page, or a reusable UI unit, inside a Site |
| **Website** | The built output of a Site, ready to deploy |
| **Template** | A published Site you can download with `npx makelier add` |

## AI Agent

Makelier includes a built-in AI Agent that reads your component and page indexes to create and modify code in your Site.

### Model Support

- **Cloud Models:** Connect to supported AI providers using your own API keys.
- **Local Models:** Connect to locally hosted models through compatible inference services, such as Ollama.

### Privacy & Configuration

- **Bring Your Own API Key.** Configure your own API keys for cloud models.
- **Local Execution.** The Agent runs within your local development environment.
- **Data Transmission.** Cloud model requests send prompts and relevant project context to the configured provider. Local model requests are processed by your local inference service without sending them to a cloud model provider.


## Features

**Development**
- CLI commands for creating Sites, components, and pages
- Automatic component mounting and live browser preview
- Compatible with GSAP, Three.js, anime.js, jQuery, and other JavaScript libraries
- Per-Site Tailwind prefixes for style isolation and cross-Site sharing of components and assets
- Site-level and page-level SEO settings with automatic meta and Open Graph tag generation

**Build & Delivery**
- Visual Content Editor: Customize text and images directly in the browser. Export your edits as a standalone HTML file without modifying your Site source
- Independent builds per Site with configurable image optimization
- Export WordPress Block Plugin for client projects or commercial distribution
- Export WordPress themes with customizable panels for each page
- Export Shopify themes ready for visual customization and storefront launch
- React app export for component reuse in React projects
- Standalone HTML output ready for CDNs, Nginx, or any static host

<!-- TODO: link a real example of an exported WordPress block -->


## Table of Contents

- [1. Quick Start](#1-quick-start)
- [2. System Architecture](./docs/en/system-architecture.md)
- [3. Site Configuration](./docs/en/site-configuration.md)
- [4. Using AI Agents](./docs/en/ai-agents.md)
- [5. Downloading Website Templates](./docs/en/website-templates.md)
- [6. Creating a Site](./docs/en/creating-a-site.md)
- [7. Adding Components](./docs/en/adding-components.md)
- [8. Adding Pages](./docs/en/adding-pages.md)
- [9. Global Styles](./docs/en/global-styles.md)
- [10. Custom HTML Template](./docs/en/custom-html-template.md)
- [11. Cross-Site Resource Reuse](./docs/en/cross-site-reuse.md)
- [12. React Integration](./docs/en/react-integration.md)
- [13. Using Blocks in WordPress](./docs/en/wp-integration.md)
- [14. Applying to WordPress Themes](./docs/en/wp-theme.md)
- [15. Applying to Shopify Themes](./docs/en/shopify-theme.md)
- [16. Makelier Configuration](./docs/en/sys-configuration.md)
- [17. Browser & Device Support](#17-browser--device-support)
- [18. Contributing](#18-contributing)
- [19. Plugins](#19-plugins)
- [20. Development Environment](#20-development-environment)
- [21. Support & Acknowledgements](#21-support--acknowledgements)
- [22. License](#22-license)


## 1. Quick Start

Requirements: Node.js 22.12.0+

> **Focus exclusively on `sites/`**
> After cloning the repository and installing dependencies, you can do all your daily development inside the `sites/` directory. Create components, pages, styles, and assets inside the Site you want to work on.


Just want a ready-made template? Download any published Site:

```bash
npx makelier list
npx makelier add product-elegant
```

Browse templates and live previews in the [Makelier Marketplace](https://makelier.com/).


### 1.1 Installation & Setup

```bash
npm install
npm run build
npm run dev     # http://localhost:3000
```

On first use, run `npm run build` to generate TypeScript configuration and component/page indexes for the Agent.

> Run `npm run build` before your first `dev` to generate the TypeScript configuration and component/page indexes required by the AI Agent.

### 1.2 CLI Commands (Development & Build)

All sites are located in `sites/`, with each subdirectory representing an independent website.

> The directory name, `name` in `site.json`, and `name` in `package.json` must match.

| Task | Command |
|---|---|
| Develop a Site | `npm run dev -- my-site` |
| Build a Site | `npm run build -- my-site` # Build a specific Site <br>`npm run build -- all` # Build all Sites |
| Preview a Site | `npm run preview -- my-site` |
| TypeScript Type Checking | `npm run typecheck` |
| Export React App | `npm run mkl -- export:react my-site` # Export a specific Site <br>`npm run mkl -- export:react all` # Export all Sites <blockquote>Output directory: `dist-react/`</blockquote> |
| Export WordPress Blocks | `npm run mkl -- export:wp-blocks my-site` <blockquote>Output directory: `dist-wp-blocks/`</blockquote> |
| Export WordPress Theme | `npm run mkl -- export:wp-theme my-site` <blockquote>Output directory: `dist-wp-theme/`</blockquote> |
| Export HTML Editor | `npm run mkl -- export:html-ed my-site` <blockquote>Output directory: `dist/html-editor/`</blockquote> |


### 1.3 CLI Commands (Quick Setup)

| Task | Command |
|---|---|
| Create a site | `npm run create:site -- my-site` |
| Create a component | `npm run create:component -- "Hero" --site my-site` |
| Create a page | `npm run create:page -- "Pricing" --site my-site` |

All creation commands support the optional `--prefix` flag:

```bash
npm run create:site -- my-site --prefix myprefix
npm run create:component -- "Hero" --site my-site --prefix myprefix
npm run create:page -- "Pricing" --site my-site --prefix myprefix
```


### 1.4 Workflow

![Architecture](./docs/images/architecture.svg)


### 1.5 Site Development Workspace

```sh
Makelier/
│   ...
└── sites/
    ├── site-a/
    │   ├── src/
    │   │   ├── pages/              # Website pages
    │   │   ├── components/         # Reusable UI components
    │   │   └── styles/             # Global styles
    │   │
    │   ├── public/                 # Static assets
    │   └── dist/                   # Built website
    │
    ├── site-b/
    └── site-c/     
```


## [2. System Architecture](./docs/en/system-architecture.md)
## [3. Site Configuration](./docs/en/site-configuration.md)
## [4. Using AI Agents](./docs/en/ai-agents.md)
## [5. Downloading Website Templates](./docs/en/website-templates.md)
## [6. Creating a Site](./docs/en/creating-a-site.md)
## [7. Adding Components](./docs/en/adding-components.md)
## [8. Adding Pages](./docs/en/adding-pages.md)
## [9. Global Styles](./docs/en/global-styles.md)
## [10. Custom HTML Template](./docs/en/custom-html-template.md)
## [11. Cross-Site Resource Reuse](./docs/en/cross-site-reuse.md)
## [12. React Integration](./docs/en/react-integration.md)
## [13. Using Blocks in WordPress](./docs/en/wp-integration.md)
## [14. Applying to WordPress Themes](./docs/en/wp-theme.md)
## [15. Applying to Shopify Themes](./docs/en/shopify-theme.md)
## [16. Makelier Configuration](./docs/en/sys-configuration.md)



## 17. Browser & Device Support

### 17.1 Desktop Browsers

| Browser | Minimum version |
| ----- | ----- |
| **Google Chrome** | **v112+** |
| **Microsoft Edge** | **v112+** |
| **Apple Safari** | **v16.5+** |
| **Mozilla Firefox** | **v117+** |
| **Internet Explorer** | ❌ **Not supported** |

### 17.2 Mobile OS & Devices

| OS / Device | Browser / Engine | Minimum supported OS version |
| ----- | ----- | ----- |
| **iPhone / iPad** | **iOS Safari** / WebKit | **iOS 16.0.3+** |
| **Android phones / tablets** | **Chrome for Android** | **Android 10+** |


## 18. Contributing

**Share Your Creations**

We welcome Sites created and shared by the community! To contribute yours, submit a Pull Request that adds a new Site (`sites/{your-site-name}/`).

1. Fork and clone the repository, then run `npm install`.
2. Create your Site and test it locally.
3. Submit a Pull Request with a clear description of the Site.

**Site PR Checklist**

- [ ] Changes are strictly inside `sites/{your-site-name}/`.
- [ ] Directory name uses kebab-case and matches `name` in `site.json` and `package.json`.
- [ ] The Site builds and passes type checks.
- [ ] All dependencies are declared in the corresponding Site's `package.json`.
- [ ] Generated files (`dist/`, `index.json` files, `tsconfig.json`) are excluded.

## 19. Plugins

Add your own `mkl` commands, such as a custom exporter, by dropping a folder into `plugins/`. See [Plugin Manual](./docs/en/plugins.md).


## 20. Development Environment

- [Tailwind CSS](https://tailwindcss.com/) **4.x.x+**
- [Vite](https://vite.dev/) **8.x.x+**
- [TypeScript](https://www.typescriptlang.org/) **7.x.x+**
- [Preact](https://preactjs.com/) **11.x.x+** (Not included in the generated output or browser runtime.)


## 21. Support & Acknowledgements

Makelier is an open-source project dedicated to bringing an engineering-driven approach to the development of purely static, creative, and interactive websites. It aims to make website template creation, customization, reuse, sharing, and delivery simpler and more efficient — bringing static website development back to the joy of creation.

Through a tool-driven and structured development workflow, we aim to eliminate tedious processes and let developers focus on frontend creation, UI design, and interactive experiences, while enjoying the pure pleasure of building things.

If you find this project useful, your support will be a great motivation for us to keep improving and growing!

Thank you!


## 22. License

Licensed under the [MIT License](https://opensource.org/licenses/MIT).