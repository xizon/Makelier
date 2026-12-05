# Makelier

<p align="center">
  <a href="https://github.com/xizon/Makelier">
      <img src="./docs/images/brand.svg" alt="Makelier" width="450">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.3.5 alpha-green?style=flat-square" alt="Version" />
</p>

<p align="center">
  🇺🇸 <a href="./README.md">English</a> &nbsp;|&nbsp; 🇨🇳 <a href="./README.zh-CN.md">简体中文</a> &nbsp;/&nbsp; <b>繁體中文</b>
</p>

**使用原生 Web 技術建置可由 AI 持續迭代的 HTML 網站，並將元件一鍵轉換為可交付的 WordPress 區塊或主題。**

AI 可以在幾秒鐘內產生一個網站，但真正的挑戰在於如何讓它保持可維護性。Makelier 將 HTML、CSS 和 JavaScript 組織成結構清晰的原始碼檔案，讓 AI 產生的網站能夠持續迭代，而不必每次都從頭開始。

<!-- TODO: 替換為工作區和 AI Agent 的截圖或 GIF -->
![code cards](./docs/images/makelier-preview.gif)

## 為甚麼選擇 Makelier

- **原生技術，無框架執行時。** 使用 **Template**（TSX，負責 HTML 結構）、**Controller**（TypeScript，負責互動邏輯）和 **Style**（Tailwind / 原生 CSS）進行開發。建置後輸出獨立的 HTML 頁面和資原始碼檔案，無需 React 或 Vue 執行時。TSX 僅在建置階段作為範本語法使用。
- **專為 AI 輔助迭代而設計。** 每個元件都有清晰的結構（範本、控制器、樣式），幫助內建 AI Agent 以及 Cursor、Codex、Antigravity 和 Claude Code 等外部工具進行有針對性的修改，並維護現有程式碼。
- **不止於網站交付。** 通過一條命令，即可將可復用元件導出為 WordPress Block Plugin，或 React 應用。
- **專案由你掌控。** 所有檔案均保存在本地，您可以建置整潔且易於維護的 HTML 頁面及靜態資源，既可用於各類托管平台，也可集成到 PHP、Java、Next.js 或 WordPress 等環境中。

## 工作原理

一個 **Project（專案）** 包含一個或多個 **Site（站點）**。每個 Site 都是一個獨立的開發沙箱，擁有自己的頁面、元件、樣式和建置輸出。每個 Site 都可以建置為一個獨立的 **Website（網站）**。在需要時，不同 Site 之間也可以共享元件和靜態資源。

| 術語 | 說明 |
|---|---|
| **Project（專案）** | 包含一個或多個 Site 的工作區 |
| **Site（站點）** | 擁有獨立原始碼檔案和設定的網站專案 |
| **Page / Component（頁面 / 元件）** | Site 內的頁面或可復用 UI 單元 |
| **Website（網站）** | Site 建置產生的、可直接部署的網站 |
| **Template（範本）** | 已發佈的 Site，可通過 `npx makelier add` 下載 |

## AI Agent

Makelier 內建 AI Agent，可讀取元件和頁面索引，在你的 Site 中創建和修改程式碼。

### 模型支援

- **雲端模型：** 使用你自己的 API Key 連接受支援的 AI 服務提供商。
- **本地模型：** 通過相容的本地推理服務連接本地部署的模型，例如 Ollama。

### 隱私與設定

- **自帶 API Key（Bring Your Own API Key）：** 為雲端模型設定你自己的 API Key。
- **本地執行：** Agent 在你的本地開發環境中執行。
- **數據傳輸：** 使用雲端模型時，請求中的提示詞和相關專案上下文會發送到所設定的模型服務提供商。使用本地模型時，請求由本地推理服務處理，不會發送給雲端模型服務提供商。

## 適用人群

**如果你符合以下情況，Makelier 可能適合你：**

- 使用 AI 建置 HTML 靜態網站，並希望獲得易於定制、擴展以及集成到其他系統中的程式碼
- 偏好原生 HTML/CSS/JS，而不是依賴前端框架執行時
- 為客戶開發網站，或建置可復用的 WordPress 區塊或主題



## 功能特色

**開發**

- 通過 CLI 命令創建 Site、元件和頁面
- 自動掛載元件，並在瀏覽器中實時預覽
- 相容 GSAP、Three.js、anime.js、jQuery 等 JavaScript 庫
- 每個 Site 使用獨立的 Tailwind 前綴實現樣式隔離，同時支援跨 Site 共享元件和靜態資源
- 支援 Site 級別和頁面級別的 SEO 設定，自動產生 meta 和 Open Graph 標籤

**建置與交付**

- 視覺內容編輯器：直接在瀏覽器中自訂文字和圖片，並將修改後的內容匯出為獨立 HTML 檔案，不會影響原始 Site 原始碼
- 每個 Site 獨立建置，並支援設定圖片優化
- 導出 WordPress Block Plugin，可用於客戶專案或商業分發
- 導出 React 應用，方便在 React 專案中復用元件
- 輸出獨立 HTML，可部署到 CDN、Nginx 或任何靜態托管平台

<!-- TODO: 添加一個真實的 WordPress 區塊導出示例 -->



## 目錄

- [1. 快速開始](#1-快速開始)
- [2. 系統架構](./docs/zh-Hant/system-architecture.md)
- [3. 設定站點資訊](./docs/zh-Hant/site-configuration.md)
- [4. 使用 AI Agent](./docs/zh-Hant/ai-agents.md)
- [5. 下載網站範本](./docs/zh-Hant/website-templates.md)
- [6. 新建 Site](./docs/zh-Hant/creating-a-site.md)
- [7. 新增元件](./docs/zh-Hant/adding-components.md)
- [8. 新增頁面](./docs/zh-Hant/adding-pages.md)
- [9. 管理全局樣式](./docs/zh-Hant/global-styles.md)
- [10. 自定義 HTML 頁面範本](./docs/zh-Hant/custom-html-template.md)
- [11. 跨 Site 資源復用](./docs/zh-Hant/cross-site-reuse.md)
- [12. 在 React 專案中使用元件](./docs/zh-Hant/react-integration.md)
- [13. 在 WordPress 中使用 Block](./docs/zh-Hant/wp-integration.md)
- [14. Makelier 設定](./docs/zh-Hant/sys-configuration.md)
- [15. 瀏覽器與設備相容性](#15-瀏覽器與設備相容性)
- [16. 參與貢獻](#16-參與貢獻)
- [17. 開發環境](#17-開發環境)
- [18. 支援與感謝](#18-支援與感謝)
- [19. 許可證](#19-許可證)

## 1. 快速開始

環境要求：Node.js 22.12.0+

> **只需要關注 `sites/`**
> 克隆專案並安裝依賴後，日常開發只發生在 `sites/` 目錄：在自己的 Site 里編寫元件、頁面、樣式和靜態資源即可。


如果你只想使用現成的網站範本，也可以下載已發佈的 Site：

```bash
npx makelier list
npx makelier add product-elegant
```

在 [Makelier 範本市場](https://makelier.com/) 瀏覽範本和在線預覽。

### 1.1 安裝與設定

```bash
npm install
npm run build
npm run dev     # http://localhost:3000
```

首次使用時，執行 `npm run build`，產生 TypeScript 設定以及 AI Agent 所需的元件和頁面索引。

> 首次執行 `dev` 之前，請先執行 `npm run build`，以產生 AI Agent 所需的 TypeScript 設定和元件、頁面索引。

### 1.2 CLI 命令（開發與建置）

所有 Site 都位於 `sites/` 目錄中，每個子目錄代表一個獨立的網站專案。

> 專案包含一個名為 `product-elegant` 的示例。目錄名稱、`site.json` 中的 `name` 和 `package.json` 中的 `name` 必須保持一致。

| 任務 | 命令 |
|---|---|
| 開發指定 Site | `npm run dev -- my-site` |
| 建置指定 Site | `npm run build -- my-site` |
| 預覽指定 Site | `npm run preview -- my-site` |
| 檢查 TypeScript | `npm run typecheck` |
| 導出 React 應用 | `npm run export:react -- my-site` |
| 導出 WordPress 外掛 | `npm run export:wp-blocks -- my-site` |
| 導出 HTML 編輯器 | `npm run export:html-ed -- my-site` |
| 建置所有 Site | `npm run build -- all` |
| 為所有 Site 導出 React 應用 | `npm run export:react -- all` |

**注意事項**

- 每個 Site 的建置產物都會輸出到各自的 `dist/` 目錄。
- `dev` 和 `preview` 每次僅支援執行一個 Site，不支援 `all`。
- 兩者默認使用 3000 端口，不要同時執行。
- `export:wp-blocks` 每次僅支援一個 Site（不支援 `all`），外掛輸出到 `dist-wp`。詳見 [13. 在 WordPress 中使用 Block](./docs/zh-Hant/wp-integration.md)。
- `export:html-ed` 會先建置該 Site（加 `--no-build` 可沿用已有的 `dist/`），每次僅支援一個 Site（不支援 `all`），編輯器輸出到 `dist/html-editor`。詳見 [屬性與編輯器控件](./docs/zh-Hant/editor-controls.md)。

### 1.3 CLI 命令（快速創建）

| 任務 | 命令 |
|---|---|
| 創建 Site | `npm run create:site -- my-site` |
| 創建元件 | `npm run create:component -- "Hero" --site my-site` |
| 創建頁面 | `npm run create:page -- "Pricing" --site my-site` |

所有創建命令均支援可選的 `--prefix` 參數：

```bash
npm run create:site -- my-site --prefix myprefix
npm run create:component -- "Hero" --site my-site --prefix myprefix
npm run create:page -- "Pricing" --site my-site --prefix myprefix
```



### 1.4 工作流

![Architecture](./docs/images/architecture.zh-Hant.svg)

### 1.5 Site 開發工作目錄

```sh
Makelier/
│   ...
└── sites/
    ├── site-a/
    │   ├── src/
    │   │   ├── pages/              # 網站頁面
    │   │   ├── components/         # 可復用 UI 元件
    │   │   └── styles/             # 全局樣式
    │   │
    │   ├── public/                 # 靜態資源
    │   └── dist/                   # 建置輸出的網站
    │
    ├── site-b/
    └── site-c/
```


## [2. 系統架構](./docs/zh-Hant/system-architecture.md)
## [3. 設定站點資訊](./docs/zh-Hant/site-configuration.md)
## [4. 使用 AI Agent](./docs/zh-Hant/ai-agents.md)
## [5. 下載網站範本](./docs/zh-Hant/website-templates.md)
## [6. 新建 Site](./docs/zh-Hant/creating-a-site.md)
## [7. 新增元件](./docs/zh-Hant/adding-components.md)
## [8. 新增頁面](./docs/zh-Hant/adding-pages.md)
## [9. 管理全局樣式](./docs/zh-Hant/global-styles.md)
## [10. 自定義 HTML 頁面範本](./docs/zh-Hant/custom-html-template.md)
## [11. 跨 Site 資源復用](./docs/zh-Hant/cross-site-reuse.md)
## [12. 在 React 專案中使用元件](./docs/zh-Hant/react-integration.md)
## [13. 在 WordPress 中使用 Block](./docs/zh-Hant/wp-integration.md)
## [14. Makelier 設定](./docs/zh-Hant/sys-configuration.md)



## 15. 瀏覽器與設備相容性

### 15.1 桌面端瀏覽器

| 瀏覽器 | 最低版本 |
| ----- | ----- |
| **Google Chrome** | **v112+** |
| **Microsoft Edge** | **v112+** |
| **Apple Safari** | **v16.5+** |
| **Mozilla Firefox** | **v117+** |
| **Internet Explorer** | ❌ **Not supported** |

### 15.2 移動操作系統與設備

| 操作系統/設備 | 瀏覽器 | 最低 OS 版本 |
| ----- | ----- | ----- |
| **iPhone / iPad** | **iOS Safari** / WebKit | **iOS 16.0.3+** |
| **Android phones / tablets** | **Chrome for Android** | **Android 10+** |


## 16. 參與貢獻

我們歡迎開發者通過分享創作、報告問題、提出建議和完善文檔等方式參與 Makelier 的建設。

### 16.1 分享你的創作

我們歡迎社區開發者創建並分享自己的 Site！

如果你希望將自己的創作貢獻給 Makelier，可以針對新站點（`sites/{your-site-name}/`）提交 Pull Request。

請按照下方的貢獻工作流進行操作。

### 16.2 報告問題與提出建議

如果你在使用過程中遇到問題，或者對專案有任何想法和建議，歡迎通過 GitHub Issues 與我們交流。

- **Bug 報告**：描述遇到的問題、復現步驟以及預期結果。
- **功能建議**：提出你希望增加的功能或改進方向。
- **其他反饋**：分享使用體驗、發現的問題或任何有價值的想法。

### 16.3 貢獻工作流

1. Fork 並 Clone 專案倉庫。
2. 安裝依賴：`npm install`
3. 根據貢獻類型進行相應的開發或修改。
4. 在本地進行測試，確保修改符合預期。
5. 提交 Pull Request，並清晰描述本次修改的內容和目的。

### 16.4 PR 檢查清單

**通用檢查清單（適用於所有 PR）**

- [ ] 修改內容符合專案定位和發展方向。
- [ ] 程式碼遵循現有的專案結構和編碼規範。
- [ ] 建置和類型檢查通過（適用時）。
- [ ] 不包含無關修改或不必要的產生檔案。
- [ ] PR 描述清晰說明瞭修改內容和目的。

**Site PR 專屬檢查清單**

- [ ] 所有變更嚴格限制在 `sites/{your-site-name}/` 目錄內。
- [ ] 目錄名稱使用 kebab-case，並與 `site.json` 和 `package.json` 中的 `name` 保持一致。
- [ ] Site 建置和類型檢查均通過。
- [ ] 所有依賴均聲明在對應 Site 的 `package.json` 中。
- [ ] 不提交產生檔案（`dist/`、`index.json` 檔案、`tsconfig.json`）。


## 17. 開發環境

- [Tailwind CSS](https://tailwindcss.com/) **4.x.x+**
- [Vite](https://vite.dev/) **8.x.x+**
- [TypeScript](https://www.typescriptlang.org/) **7.x.x+**
- [Preact](https://preactjs.com/) **11.x.x+** （不包含在最終產物或瀏覽器執行時中。）


## 18. 支援與感謝

Makelier 是一個開源專案，致力於將純靜態創意互動網站的開發流程工程化，讓網站範本的創建、定制、復用、分享與交付變得更加簡單高效，讓靜態網站開發回歸創作本身。

我們希望通過工具化、工程化的開發方式，減少繁瑣的開發流程，讓開發者回歸前端創作本身，專注於界面設計與互動體驗，享受純粹的創造樂趣。

如果你覺得這個專案對你有所幫助，你的支援將是我們持續改進與發展的動力！

感謝！

**感謝你對 Makelier 的關注與支援！**

## 19. 許可證

Licensed under the [MIT](https://opensource.org/licenses/MIT).

