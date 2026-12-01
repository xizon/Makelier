
# 9. 管理全局樣式


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)


專案使用 Tailwind CSS v4 管理全局樣式，並通過自定義前綴（Prefix）區分 Makelier 的工具類，減少與第三方樣式及宿主頁面之間的命名衝突。每個 Site 都擁有獨立的全局樣式，統一存放在該 Site 的 `src/styles/` 目錄下。默認全局樣式入口為：`sites/{your_site_name}/src/styles/tailwind.css`


**默認前綴為 `mkl`**，你也可以根據實際專案需要自定義前綴。

## 9.1 全局樣式入口

在 `tailwind.css` 中引入 Tailwind CSS：

```css
@import "tailwindcss" prefix(mkl);

/* Make sure utilities used inside pages / components are always picked up. */
@source "../pages";
@source "../components";
```

其中，`prefix(mkl)` 用於設定 Tailwind CSS 的自定義前綴。

如果需要修改前綴，例如使用 `app`，只需調整為：

```css
@import "tailwindcss" prefix(app);

/* Make sure utilities used inside pages / components are always picked up. */
@source "../pages";
@source "../components";
```

注意：CSS 入口中設定的前綴，需要與頁面和元件範本中使用的前綴保持一致。

## 9.2 使用帶前綴的工具類

啓用自定義前綴後，Tailwind CSS 工具類需要在原有類名前添加前綴，並使用冒號分隔。

例如，默認使用 `mkl` 前綴時：

```tsx
export default function Example() {
    return (
        <section className="mkl:bg-primary mkl:text-white mkl:p-8">
            <h1 className="mkl:font-display mkl:text-4xl">
                Hello World
            </h1>
        </section>
    );
}
```

<details>
<summary>👉 [點擊展開]</summary>

| 原始工具類 | 使用前綴後的寫法 |
|---|---|
| `flex` | `mkl:flex` |
| `grid` | `mkl:grid` |
| `bg-primary` | `mkl:bg-primary` |
| `text-white` | `mkl:text-white` |
| `p-8` | `mkl:p-8` |
| `md:flex` | `mkl:md:flex` |
| `max-[760px]:grid-cols-1` | `mkl:max-[760px]:grid-cols-1` |

</details>

注意，前綴需要放在所有響應式變體、狀態變體和其他變體之前。

> 冒號前綴用於 Tailwind 工具類，橫線前綴用於自定義 class 和 ID。簡明命名規範請參閱[樣式規範速查](./style-conventions.md)。

## 9.3 定義基礎樣式

<details>
<summary>👉 [點擊展開]</summary>

可以通過 `@layer base` 定義網站的基礎樣式，例如頁面背景、字體和默認文本顏色：

```css
@layer base {
    body {
        margin: 0;
        font-family: Arial, sans-serif;
        background: #ffffff;
        color: #111111;
    }
}
```

基礎樣式屬於普通 CSS，不需要添加 Tailwind 前綴。

</details>

## 9.4 定義設計變量

<details>
<summary>👉 [點擊展開]</summary>

使用 Tailwind CSS v4 的 `@theme` 定義設計變量，Tailwind 會根據變量產生對應的工具類。

```css
@theme {
    --color-primary: #2563eb;
    --color-secondary: #64748b;
    --font-display: "Inter", sans-serif;
}
```

例如，使用默認 `mkl` 前綴時，可以在頁面中使用：

```tsx
<section className="mkl:bg-primary mkl:text-secondary mkl:font-display">
    Hello World
</section>
```

</details>

## 9.5 在頁面中引入全局樣式

在頁面的 `index.tsx` 中引入全局樣式：

```tsx
import '@/styles/tailwind.css';
```

這裡的 `@` 別名指向當前 Site 的 `src/` 目錄。

完成引入後，頁面範本和元件範本均可直接使用已經設定好的 Tailwind CSS 工具類，無需在每個元件範本中重復引入全局樣式。



---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)