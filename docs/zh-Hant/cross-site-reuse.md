
# 11. 跨 Site 資源復用

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

支援不同 Site 之間共享和復用元件及靜態資源，無需複製檔案或集中管理。

建置 Site 引用請先更新 TypeScript 路徑設定 `npm run build -- all`。


## 11.1 目錄結構

例如，專案中有兩個 Site：

```text
sites/
├── product-elegant/
│   ├── public/
│   │   └── assets/
│   │       └── hero-bg.webp
│   └── src/
│       ├── components/
│       │   └── pricing-cards/
│       └── pages/
│
└── second-site/
    └── src/
        ├── components/
        └── pages/
```

## 11.2 元件引用

使用 `@/site/<site-name>/components/<component-name>` 引用其他 Site 的元件。

例如，在 `second-site` 中引用 `product-elegant` 的 pricing-cards 元件：

```tsx
import PricingCards from '@/site/product-elegant/components/pricing-cards';

export default function SamplePage() {
    return (
        <main>
            <PricingCards />
        </main>
    );
}
```

## 11.3 靜態資源引用

使用 `@/site/<site-name>/assets/<file-path>` 引用其他 Site 的靜態資源。`<file-path>` 是檔案的完整路徑（包含所在的子檔案夾）加檔案名，例如 `images/parallax-bg.jpg`，而不是只寫 `parallax-bg.jpg`。

例如，引用 `product-elegant` 中的背景圖片：

```tsx
import imageUrl from '@/site/product-elegant/assets/images/parallax-bg.jpg';
export default function SamplePage() {
    return (
        <main>
            {imageUrl && <img src={imageUrl} width={300} />}
        </main>
    );
}
```


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)