
# \[補充\] 屬性與編輯器控件

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

元件 `Template` 的每個 prop，在 Site 導出到視覺化編輯器時都會變成一個可編輯的字段。兩種導出目標使用同一套 prop 和同一套 JSDoc 標籤，只需要寫一次：

| 導出目標 | 命令 | 控件出現的位置 |
| :--- | :--- | :--- |
| WordPress 區塊編輯器 | `npm run mkl -- export:wp-blocks my-site` | Block 的側邊欄，詳見 [13. 在 WordPress 中使用 Block](./wp-integration.md) |
| HTML 編輯器 | `npm run mkl -- export:html-ed my-site` | 編輯器的屬性面板，詳見 [視覺內容編輯器](#視覺內容編輯器html-編輯器) |

標籤只是普通注釋，元件在頁面里執行時不受任何影響。

## 默認控件

不寫標籤時，控件由 prop 的 TypeScript 類型決定：

| TypeScript 類型 | WordPress | HTML 編輯器 |
| :--- | :--- | :--- |
| `string` | 文本框 | 文本框 |
| `number` | 數字框 | 數字框 |
| `boolean` | 開關 | 複選框 |
| 字面量聯合（`'sm' \| 'lg'`） | 下拉選擇 | 下拉選擇 |
| 數組、對象 | 可增刪的條目 / 分組字段 | 可增刪的條目 / 分組字段 |
| `children` | 富文本編輯器 | HTML 文本域 |

## `@control` 標籤

TypeScript 類型無法表達所有資訊：`string` 說不出"這是一張圖片"，`number` 也說不出"有取值範圍"。如果想換成其他控件，在 prop 的 JSDoc 注釋里加一個 `@control` 標籤：

```tsx
type ParallaxProps = {
    /** @control image */
    image?: string;
    imageAlt?: string;

    /** @control range min=0 max=1 step=0.1 */
    overlay?: number;
};
```

寫法是 `/** @control <標籤> [key=value ...] */`。

| 標籤 | 適用於 | WordPress | HTML 編輯器 |
| :--- | :--- | :--- | :--- |
| *（不寫）* | 任意 | 該類型的默認控件，見上表 | 相同 |
| `@control string` | `string` | 強制為普通文本框，即使名稱以 `image`、`src`、`color` 結尾（關閉下面提到的按名稱猜測） | 相同 |
| `@control image` | `string` | 媒體庫上傳 + 預覽（屬性保存圖片 URL） | URL 輸入框、上傳按鈕和預覽 |
| `@control video` | `string` | 媒體庫上傳視頻，帶小預覽（屬性保存視頻 URL） | URL 輸入框、上傳按鈕和預覽 |
| `@control icon` | `string` | 圖標，粘貼 SVG 程式碼：單行文本域（可橫向滾動，拖動右下角可放大），旁邊有預覽塊 | SVG 程式碼輸入框 |
| `@control color` | `string` | 圓形色塊 + 取色器，另有文本框 | 取色器 + 文本框 |
| `@control textarea` | `string` | 多行文本 | 多行文本 |
| `@control html` | `string` | 富文本編輯器（見下方說明） | HTML 文本域（直接編輯標記） |
| `@control number` | `number` | 數字框，可選參數 `min`、`max`、`step` | 相同 |
| `@control range` | `number` | 滑塊 + 數字輸入框。`min` 和 `max` 必填，`step` 可選 | 滑塊，並顯示當前值 |
| `@control radio` | 字面量聯合 | 單選按鈕，代替下拉選擇 | 相同 |
| `@control checkbox` | `boolean` | 複選框，代替開關 | 複選框 |

- 注釋要單獨寫一行，緊挨在 prop 上方。和前一個 `{` 或 `;` 寫在同一行的注釋不會被識別。
- 標籤作用於它所在的 prop。標在數組（`string[]`、`number[]` 等）上時，作用於每一個元素；對象和數組元素內部的 prop 同樣適用。
- 參數寫成 `key=value`，用空格分隔：`@control number min=1 max=12`。標籤後面的其他文字會被當作說明忽略。只有 `number` 和 `range` 有參數（`min`、`max`、`step`）。
- `step` 默認是 1，所以小數範圍需要寫：`@control range min=0 max=1 step=0.01`。
- `radio` 適合選項少而且文字短的情況，選項很多時下拉更好用。`checkbox` 只是外觀不同：當標籤讀起來是一個"選擇"（如"在新標籤頁打開"）時用它，普通的開/關設定繼續用開關。
- 未知標籤（比如拼錯成 `@control imgae`）、標在類型不匹配的 prop 上、`range` 缺少 `min` / `max`、參數無法使用，這些都會被忽略，導出時會打印警告。
- 沒寫標籤的 prop 使用其類型的默認控件；但名稱以 `image`、`img`、`photo`、`picture`、`thumbnail`、`poster`、`avatar`、`src` 或 `color` 結尾的 `string`，仍會得到圖片或顏色控件。這是為兼容舊元件保留的，新元件請顯式寫標籤。

## 標題與提示文字

標題默認由 prop 名稱生成（`heroImage` 變成 "Hero Image"）。再有兩個標籤可以改變編輯器里顯示的內容，它們適用於任何 prop，有沒有 `@control` 都可以：

| 標籤 | 作用 |
| :--- | :--- |
| `@label 文字` | 替換由 prop 名稱生成的標題。數組和對象則是其面板的標題。只取第一行 |
| `@help 文字` | 顯示在控件下方的提示文字（數組和對象顯示在列表上方）。可以寫成多行 |

```tsx
type ParallaxProps = {
    /**
     * @control image
     * @label Select Your Image
     * @help Use a wide photo, at least 1600px.
     */
    image?: string;
};
```

- 也可以和控件標籤寫在同一行：`/** @control image  @label Select Your Image */`。
- 注釋開頭的描述文字（`/** Notice title. */`）是寫給開發者看的，不會被當作標題或提示。
- 標籤後面沒有文字會被忽略，導出時會打印警告。
- 字符串、數字列表里的緊湊元素不顯示提示文字。

## 模板需要配合的地方

編輯器把這些值都當作字符串保存，所以部分控件要求模板用特定方式輸出。

> **關於 `textarea` 與換行：** 編輯器會把換行保存在值里，但 HTML 會把換行摺疊成空格。輸出該值的元素需要加 `white-space: pre-line`（Tailwind 寫法為 `whitespace-pre-line`，要帶上 Site 前綴，例如 `mkl:whitespace-pre-line`），否則多行文本會顯示成一行。例如在 `style.css` 里：`.mkl-parallax__body { white-space: pre-line; }`。

> **關於 `html`：** 編輯器把 HTML 以字符串保存，模板需要把它當作標記輸出，例如 `<div dangerouslySetInnerHTML={{ __html: body }} />`，否則會被當作文本轉義。

> **關於 `icon`：** 屬性把 SVG 程式碼當作字符串保存，模板需要把它當作標記輸出，例如 `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`。如果希望圖標跟隨文字顏色，SVG 里用 `fill="currentColor"`（或 `stroke="currentColor"`）。在 WordPress 中，預覽塊是把 SVG 當作圖片畫出來的，所以始終顯示為黑色，並且不會執行腳本。只粘貼來源可信的 SVG，因為它會原樣輸出到頁面里。

> **關於 `video`：** 屬性只保存 URL，模板里需要自己用 `<video>` 元素輸出；如果視頻需要封面圖，再單獨用一個 `@control image` 的 prop。

## 視覺內容編輯器（HTML 編輯器）

HTML 編輯器讓你在瀏覽器里直接修改每個頁面上元件的文字、圖片等 prop 值，並把結果保存為獨立的 HTML 文件，不會改動 Site 的源碼。

```bash
npm run mkl -- export:html-ed my-site
```

- 命令會先執行一次正常構建，保證編輯器與當前源碼一致。加上 `--no-build` 可以沿用已有的 `dist/`：`npm run mkl -- export:html-ed my-site --no-build`。
- 目前僅支持導出**單個 Site**，不支持 `all`。
- 編輯器輸出到該 Site 的 `dist/html-editor` 目錄。
- `image`、`video` 控件上傳的文件默認會嵌入頁面。在基於 Chromium 的瀏覽器里，可以一次性連接 Site 的 `dist/` 文件夾，之後上傳的文件會保存到 `dist/assets/uploads/`。構建會清空 `dist/`，如果這些文件需要在重新構建後保留，請複製到 Site 的 `public/` 目錄。
- 修改了元件或 prop 標籤後，需要重新執行導出命令。

---

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)
