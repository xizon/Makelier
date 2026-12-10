
# 10. 自定義 HTML 頁面範本

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)


每個 Site 都可以使用自己的 `site.html`，定義整個 Site 共用的 HTML 文檔外殼。創建 `site.html` 時要保證 `template` 字段 指向它，兩者不一致就修正其一。

默認情況下，Core 會自動產生規範的 HTML 文檔結構，包括字符集、響應式視口和 SEO 資訊等。如果需要接入第三方統計程式碼、調整 `<head>` 或增加自定義 `<meta>`，可以提供自己的 HTML 範本。

## 10.1 範本檔案位置

在 Site 根目錄下創建 `site.html`：

```text
sites/{your_site_name}/
├── site.json
├── site.html
├── src/
└── ...
```

在 `site.json` 中通過 `template` 字段指定範本路徑：

```json
{
    "template": "./site.html"
}
```

範本路徑相對於 Site 根目錄。

如果沒有設定 `template`，Core 將使用內建的默認 HTML 範本。

## 10.2 範本示例

```html
<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <title>${title}</title>

    <meta name="description" content="${description}" />

    <!--app-canonical-->
    <!--app-styles-->
</head>

<body class="${bodyClass}">
    <!--app-container-->

    <!-- Third-party libraries: Must be loaded before "app-scripts" -->
    <script src="./vendor/three.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>


    <!--app-scripts-->
</body>
</html>
```

自定義範本可以直接通過 `<script>` 引入外部的第三方庫（CDN 或自己托管的檔案均可）。此時只需在 Site 的 `package.json` 中設定 `build.externals`，即可避免這些庫被重復打包：

```json
{
    "build": {
        "externals": {
            "three": "THREE",
            "gsap": "gsap"
        }
    }
}
```

> **注意**
> - `<script>` 必須放在 `<!--app-scripts-->` 之前，保證全局變量先於元件腳本可用。
> - gsap 的 CDN 地址和版本僅為示意，請替換為實際可用的資源，並與 `package.json` 中聲明的依賴版本保持相容。
> - Three.js 自 r161 起官方不再提供 `three.min.js` 全局建置，無法直接從 CDN 加載新版本。請使用 [umd-three](https://github.com/xizon/umd-three) 自行建置，見下方說明。
> - `externals` 的詳細說明見[新建 Site](#6-新建-site) 中「方式二」的 External 設定。


## 10.3 佔位符

<details>
<summary>👉 [點擊展開]</summary>

| 佔位符 | 說明 |
| :--- | :--- |
| `${lang}` | 頁面語言，優先使用 Page 設定，否則使用 Site 默認語言 |
| `${title}` | 頁面標題 |
| `${description}` | 頁面描述 |
| `${keywords}` | 頁面關鍵詞 |
| `${bodyClass}` | 頁面 body 的 CSS 類名 |
| `${siteTitle}` | Site 名稱 |

</details>

## 10.4 HTML 注入標記

<details>
<summary>👉 [點擊展開]</summary>

| 標記 | 說明 |
| :--- | :--- |
| `<!--app-meta-->` | 注入頁面相關的 Meta 資訊 |
| `<!--app-canonical-->` | 注入 Canonical 鏈接 |
| `<!--app-styles-->` | 注入頁面所需的 CSS 樣式 |
| `<!--app-container-->` | 注入頁面主體 HTML 內容 |
| `<!--app-scripts-->` | 注入頁面所需的 JavaScript 腳本 |

</details>


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)