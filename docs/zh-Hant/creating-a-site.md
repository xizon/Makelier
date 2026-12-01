
# 6. 新建 Site


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

所有網站統一存放在 `sites/` 目錄下，每個子目錄代表一個獨立的 Site，目錄名使用 kebab-case。

目錄結構如下：

```sh
sites/
└── {your_site_name}/
    ├── site.json
    ├── package.json
    ├── component-index.json     # [自動產生] 建置時產生
    ├── page-index.json          # [自動產生] 建置時產生
    ├── tsconfig.json            # [自動產生] 建置時產生
    ├── public/
    ├── src/
    │   ├── styles/
    │   │   └── tailwind.css
    │   ├── components/
    │   └── pages/
    └── dist/                    # [自動產生] 建置輸出目錄
```

## 6.1 方式一：通過命令快速創建（推薦）

使用 CLI 命令創建一個完整的 Site：

```bash
npm run create:site -- my-site
```

也可以指定 Tailwind CSS Prefix：

```bash
npm run create:site -- my-site --prefix myprefix
```

默認元件和頁面的具體檔案結構及內容，分別參考[新增元件](#7-新增元件)和[新增頁面](#8-新增頁面)中的命令創建方式。


## 6.2 方式二：手動創建（進階）

如果你不想通過命令一鍵初始化檔案，可以按步驟創建這些檔案。章節內容也包含了每個檔案的詳細說明和注意細節。

<details>
<summary>👉 [點擊展開]</summary>

### 步驟

1. 創建一個新的 Site 目錄。
2. 創建 `site.json` 和 `package.json`。
3. 創建 `public/`、`src/styles/`、`src/components/` 和 `src/pages/` 目錄。
4. 根據需要調整依賴及建置設定。
5. 根據需要創建元件和頁面。
6. 執行建置命令：

```bash
npm run build -- {your_site_name}
```

**注意：**

目錄名稱、`site.json` 中的 `name` 和 `package.json` 中的 `name` 必須保持一致。

完整的 Site 目錄結構請參考[系統架構](#2-系統架構)。

### site.json 設定

設定示例：

```json
{
    "name": "my-site",
    "version": "1.0.0",
    "lang": "en-US",
    "title": "My Site",
    "description": "This is a site automatically created by the CLI..",
    "author": {
        "name": "Your Name",
        "website": "https://example.com",
        "email": "hello@example.com"
    },
    "template": "./site.html",
    "paths": {
        "src": "./src",
        "public": "./public",
        "dist": "./dist"
    },
    "entries": {
        "pages": "./src/pages",
        "components": "./src/components",
        "styles": "./src/styles"
    }
}
```

### package.json 設定

每個 Site 通過自己的 `package.json` 管理依賴及建置設定。

```json
{
    "name": "product-elegant",
    "private": true,
    "version": "1.0.0",
    "dependencies": {
        "gsap": "^3.15.1",
        "three": "^0.177.0"
    },
    "devDependencies": {
        "@types/three": "^0.177.0"
    },
    "build": {
        "externals": {}
    },
    "x-build-externals-description": "To exclude dependencies from the bundle, add them to build.externals and specify their global variable names."
}
```

**External 設定說明：**

默認情況下，Site 依賴會正常打包到最終產物中。

如果希望某些依賴不進入 Bundle，而是使用宿主環境已經提供的全局變量，可以將它們添加到 `build.externals` 中。

設定格式：

```json
{
    "build": {
        "externals": {
            "npm-package-name": "GlobalVariableName",
            "gsap": "gsap",
            "three": "THREE",
            "jquery": "jQuery",
            "echarts": "echarts"
        }
    }
}
```

### External 使用示例

以 Three.js 和 GSAP 為例。

**1. 元件源碼**

元件仍然按照正常的 ES Module 方式引入依賴：

```ts
import * as THREE from 'three';
import { gsap } from 'gsap';

const scene = new THREE.Scene();

gsap.to('.demo', {
    opacity: 1,
    duration: 1
});
```

**2. 設定 package.json**

將需要 External 的依賴映射到宿主環境中的全局變量：

```json
{
    "dependencies": {
        "three": "^0.177.0",
        "gsap": "^3.15.1"
    },
    "build": {
        "externals": {
            "gsap": "gsap",
            "three": "THREE"
        }
    }
}
```

**3. HTML 頁面範本加載依賴**

由於 External 依賴不會被打包進元件 JS，因此 HTML 頁面需要提前加載對應的 JavaScript 檔案，可以通過[自定義 HTML 頁面範本](#10-自定義-html-頁面範本)添加 `<script>` 標籤，無需修改元件源碼。

```html
<script src="https://example.com/three.min.js"></script>
<script src="https://example.com/gsap.min.js"></script>
```

以上 CDN 地址僅為示意，請替換為實際可用的資源地址。

> Three.js r161 及以上版本沒有官方的全局建置檔案，請參考[自定義 HTML 頁面範本](#10-自定義-html-頁面範本)中的 umd-three 說明。

</details>

---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)