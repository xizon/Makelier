
# 3. 設定站點資訊

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

每個 Site 都以 `sites/{your_site_name}/site.json` 管理站點基礎資訊、HTML 範本以及源碼和建置目錄。


## 3.1 設定示例

```json
{
    "name": "product-elegant",
    "version": "1.0.0",
    "lang": "en-US",
    "title": "Default Site",
    "description": "Your description.",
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

## 3.2 設定字段

| 屬性 | 類型 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `name` | `string` | ✅ | Site 唯一標識，用於系統內部識別；需與目錄名稱及 `package.json` 中的 `name` 一致 |
| `version` | `string` | ✅ | Site 版本號 |
| `lang` | `string` | ✅ | 默認語言程式碼，例如 `en-US`、`zh-CN` |
| `title` | `string` | ✅ | 默認網站標題，用於頁面 SEO 標題產生 |
| `description` | `string` | - | 默認網站描述 |
| `author` | `object` | - | 開發者資訊 |
| `template` | `string` | - | Site 級 HTML 文檔範本路徑，默認使用系統內建範本 |
| `paths` | `object` | - | Site 主要目錄路徑設定 |
| `entries` | `object` | - | 頁面、元件和全局樣式的掃描入口 |

## 3.3 paths 目錄設定

<details>
<summary>👉 [點擊展開]</summary>

用於指定 Site 的主要目錄位置：

| 屬性 | 默認路徑 | 說明 |
| :--- | :--- | :--- |
| `src` | `./src` | Site 源碼目錄 |
| `public` | `./public` | 靜態資源目錄 |
| `dist` | `./dist` | 完整建置輸出目錄 |

</details>

## 3.4 entries 入口設定

<details>
<summary>👉 [點擊展開]</summary>

用於指定 Core 掃描和處理的源碼入口：

| 屬性 | 默認路徑 | 說明 |
| :--- | :--- | :--- |
| `pages` | `./src/pages` | 頁面範本及頁面資訊入口 |
| `components` | `./src/components` | 元件源碼及元件資訊入口 |
| `styles` | `./src/styles` | 全局樣式入口 |

</details>

`paths` 和 `entries` 均提供默認值。使用標準目錄結構時，可以省略，無需重復填寫。

## 3.5 開發者資訊

<details>
<summary>👉 [點擊展開]</summary>

| 屬性 | 類型 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `name` | `string` | - | 開發者姓名 |
| `website` | `string` | - | 網站鏈接 |
| `email` | `string` | - | 電子郵箱 |

</details>



## 3.6 頁面級 SEO 設定

Site 設定提供全局默認資訊，具體頁面的 SEO 資訊仍然寫在對應頁面的 `manifest.json` 中，通過 `seo` 字段進行設定。

頁面可以根據需要覆蓋 Site 的默認語言、標題和描述等資訊。未單獨設定的字段按照 Site 默認設定處理。


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)