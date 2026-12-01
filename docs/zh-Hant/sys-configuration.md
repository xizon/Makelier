# 14. Makelier 設定

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

Makelier 支援通過專案根目錄下的 `makelier.config.ts` 進行專案級設定。

## 14.1 建置選項

| 選項 | 默認值 | 說明 |
|---|---|---|
| `build.html.beautify` | `true` | 在建置過程中啓用 HTML 格式化。 |
| `build.css.compatibility` | `true` | 啓用針對舊版瀏覽器（例如 Safari 16.0.3）的 CSS 相容性處理。 |
| `build.images.enabled` | `true` | 啓用圖片優化。 |
| `build.images.quality` | `80` | 設定圖片壓縮質量（1–100）。 |
| `build.images.formats` | `['jpeg', 'png', 'webp', 'avif']` | 指定需要優化的圖片格式。 |

## 14.2 設定示例

```ts
export default {
    build: {
        html: {
            beautify: true,
        },
        css: {
            compatibility: true,
        },
        images: {
            enabled: true,
            quality: 80,
            formats: [
                'jpeg',
                'png',
                'webp',
                'avif',
            ],
        },
    },
};
```
