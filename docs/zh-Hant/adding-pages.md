
# 8. 新增頁面


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

每個 Site 都可以包含多個獨立頁面。頁面統一放在該 Site 的 `src/pages/` 目錄下。

頁面目錄由 3 個檔案組成：

```sh
{your_page}/  
├── index.tsx     
├── style.css       
└── manifest.json 
```

## 8.1 方式一：通過命令快速創建（推薦）

使用 CLI 命令創建頁面：

```bash
npm run create:page -- "My Page" --site my-site
```

也可以指定 Tailwind CSS Prefix：

```bash
npm run create:page -- "My Page" --site my-site --prefix myprefix
```


## 8.2 方式二：手動創建（進階）

如果你不想通過命令一鍵初始化檔案，可以按步驟創建這些檔案。章節內容也包含了每個檔案的詳細說明和注意細節。

<details>
<summary>👉 [點擊展開]</summary>

### 步驟

**1. 創建目錄**

在 `sites/{your_site_name}/src/pages/` 下新建頁面目錄，目錄名使用 kebab-case。

**不要命名為 `index`**，因為 `index.html` 由建置自動產生。

```text
sites/{your_site_name}/src/pages/{your-page}/
```

**2. 編寫樣式 `style.css`**

頁面專屬樣式。自定義類名使用 Site 設定的前綴加橫線（如 `mkl-samplepage-1__hero`）。詳見[樣式規範速查](./style-conventions.md)。

**3. 編寫頁面 `index.tsx`**

此頁面負責 HTML 結構：引入全局樣式和元件，並按順序排列元件。同時支援服務端渲染調試。

```tsx
// Global styles
import '@/styles/tailwind.css';

// Custom styles
import './style.css';

// Components
import MyComponent1 from '@/components/my-component1';
import MyComponent2 from '@/components/my-component2';

export default function SamplePage() {
    return (
        <main>
            {`<!-- Comment Here -->`}
            <MyComponent1 />
            <MyComponent2 />
        </main>
    );
}
```



> **WordPress 主題範本**：要把頁面匯出為 `single`、`archive`、`404`、頁首頁尾等 WordPress 範本，請看 [語意化 Slot](./slots.md)。


**4. 填寫資訊 `manifest.json`**

每個頁面通過自己的 `manifest.json` 設定頁面資訊、輸出檔案名和 SEO 資訊。

| 屬性 | 類型 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `name` | `string` | ✅ | 頁面名稱，需與目錄名一致 |
| `type` | `string` | ✅ | 固定為 `"page"` |
| `version` | `string` | - | 頁面版本號 |
| `output` | `string` | - | 輸出檔案名，默認 `{name}.html` |
| `bodyClass` | `string` | - | 注入到 `<body>` 的類名，用於區分頁面主題，默認 `"page"` <blockquote>`bodyClass` 支援填寫多個以空格分隔的類名。自定義命名請遵循[樣式規範速查](./style-conventions.md)。</blockquote> |
| `seo` | `object` | - | 頁面 SEO 設定，見下表 |

`seo` 字段：

| 屬性 | 類型 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `title` | `string` | ✅ | 頁面標題 |
| `lang` | `string` | - | 頁面語言，不填則繼承 Site 設定中的 `lang` |
| `description` | `string` | - | 頁面描述，產生 `<meta name="description">` |
| `keywords` | `string[]` | - | 關鍵詞，產生逗號分隔的 `<meta name="keywords">` |
| `author` | `string` | - | 作者，產生 `<meta name="author">` |
| `canonical` | `string` | - | 規範鏈接，產生 `<link rel="canonical">` |
| 任意自定義鍵 | `string` / `array` | - | 以 `og:` 開頭的鍵渲染為 `<meta property="…">`；`twitter:` 及其他鍵渲染為 `<meta name="…">` |

設定示例：

```json
{
    "name": "samplepage-1",
    "version": "1.0.0",
    "type": "page",
    "output": "samplepage-1.html",
    "bodyClass": "mkl-your-body-classname1 mkl-your-body-classname2",
    "seo": {
        "lang": "en-US",
        "title": "Sample Page 1",
        "description": "Sample page 1.",
        "author": "",
        "keywords": [],
        "canonical": ""
    }
}
```

自定義 SEO 屬性：

```json
{
    "seo": {
        "...": "...",
        "og:type": "website",
        "og:image": "https://example.com/assets/share.jpg",
        "twitter:card": "summary_large_image",
        "my-custom-tag": "any-value-you-want"
    }
}
```

**5. 頁面之間的鏈接**

直接使用相對鏈接，路徑為目標頁面的輸出檔案名（`manifest.output`，未設定時為 `{name}.html`）：

```html
<a href="./samplepage-2.html">另一個頁面</a>
```

</details>


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)