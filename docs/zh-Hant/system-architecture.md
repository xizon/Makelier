

# 2. 系統架構


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

![Architecture](../images/architecture.zh-CN.svg)

## 2.1 Site 開發工作目錄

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

## 2.2 詳細目錄結構

```sh
Makelier/
├── docs                               # 文檔類
├── AGENTS.md/CLAUDE.md                # Agent 入口，只負責調度
├── package.json                       # 系統底層依賴設定（必須帶 "workspaces"）
├── tsconfig.json                      # TypeScript 設定
├── vitest.config.ts                   # 測試系統設定
├── vite.config.ts                     # VITE 建置設定
├── makelier.config.ts                 # 系統功能設定（如：圖片自適應/壓縮產生等，默認禁用）
├── core/                              # 系統核心工具鏈
├── plugins/                           # 系統外掛
├── tools/ 
├── sites/                             # 獨立 Site 集合
│   ├── {your_site_name}/
│   │   ├── site.json                  # Site 基礎設定
│   │   ├── package.json               # Site 自身的依賴設定
│   │   ├── site.html                  # 用戶自主創建：可選的 Site 級 HTML 文檔範本（默認不存在）
│   │   ├── component-index.json       # 建置產生：元件索引（供 Agent 檢索）
│   │   ├── page-index.json            # 建置產生：頁面索引（供 Agent 檢索）
│   │   ├── tsconfig.json              # 建置產生：Site 自身的 TS 設定（跨 Site 資源復用的關鍵）
│   │   ├── public/                    # Site 靜態資源目錄（建置時處理並輸出到 dist）
│   │   ├── src/
│   │   │   ├── styles/                # 全局樣式（可用於元件和頁面）
│   │   │   │   └── tailwind.css       # Tailwind CSS 全局入口
│   │   │   ├── components/            # 元件
│   │   │   │   ├── {your_component}/
│   │   │   │   │   ├── template.tsx   # HTML 範本，僅負責 HTML 結構和樣式引入
│   │   │   │   │   ├── controller.ts  # 核心動畫 / 業務邏輯，僅負責瀏覽器端互動
│   │   │   │   │   ├── style.css      # 元件樣式
│   │   │   │   │   ├── index.ts       # 一行入口：export { Template as default } from './template'（自動注冊與掛載）
│   │   │   │   │   ├── manifest.json  # 元件資訊、參數定義、依賴和使用說明
│   │   │   │   │   └── examples.md    # 元件示例
│   │   │   │   └── ...
│   │   │   └── pages/                 # 頁面
│   │   │       ├── {your_page}/
│   │   │       │   ├── index.tsx      # 客戶端和服務端入口（包含頁面 HTML 結構，負責元件排列）
│   │   │       │   ├── style.css      # 頁面專屬樣式
│   │   │       │   └── manifest.json  # 頁面資訊
│   │   │       └── ...
│   │   └── dist/                      # 完整建置輸出，可獨立預覽和部署
│   │       ├── index.html             # 默認首頁或頁面索引（按建置規則產生）
│   │       ├── samplepage-1.html
│   │       ├── samplepage-2.html
│   │       ├── assets/                # 打包後的 JS / CSS
│   │       └── ...                    # 從 public/ 處理並輸出的靜態資源
│   │      
│   ├── {your_site_name}/              # 其它 Site，基礎結構基本一致，可按需增減設定和內容
│   └── {your_site_name}/             
│ 
```

## 2.3 元件三層架構：強烈推薦，但不強制

詳見 [7.3 靈活寫法](./adding-components.md#73-靈活寫法)。


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)