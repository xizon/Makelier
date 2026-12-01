
# 13. 在 WordPress 中使用 Block

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)


Site 里的元件可以導出為 WordPress Gutenberg 外掛，在區塊編輯器中以 Block 的形式使用。

> 目前僅支援導出**單個 Site**，不支援 `all`。


## 13.1 通過命令導出（推薦）

> 導出的包會放到 `dist-wp` 目錄中.

指定 Site：
```bash
npm run export:wp -- my-site
```

## 13.2 在 WordPress 中使用

1. 執行上面的導出命令，產生該 Site 的 Gutenberg 外掛。
2. 將產生的外掛安裝到 WordPress（在後台「外掛 → 安裝外掛 → 上傳外掛」中上傳，或直接放入 `wp-content/plugins/` 目錄）。
3. 在「外掛」頁面啓用該外掛。
4. 編輯文章或頁面，在區塊編輯器中點擊「+」，搜索元件名稱，即可插入對應的 Block。

## 13.3 屬性與編輯器控件

元件 `Template` 的每個 prop 都會成為 Block 的一個屬性，側邊欄里的控件由 prop 的 TypeScript 類型決定：

| TypeScript 類型 | 編輯器控件 |
| :--- | :--- |
| `string` | 文本框 |
| `number` | 數字框 |
| `boolean` | 開關 |
| 字面量聯合（`'sm' \| 'lg'`） | 下拉選擇 |
| 數組、對象 | 可增刪的條目 / 分組字段 |
| `children` | 富文本編輯器 |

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

| 標籤 | 適用於 | 編輯器控件 |
| :--- | :--- | :--- |
| *（不寫）* | 任意 | 該類型的默認控件，見上表 |
| `@control string` | `string` | 強制為普通文本框，即使名稱以 `image`、`src`、`color` 結尾（關閉下面提到的按名稱猜測） |
| `@control image` | `string` | 媒體庫上傳 + 預覽（屬性保存圖片 URL） |
| `@control video` | `string` | 媒體庫上傳視頻，帶小預覽（屬性保存視頻 URL） |
| `@control icon` | `string` | 圖標，粘貼 SVG 程式碼：單行文本域（可橫向滾動，拖動右下角可放大），旁邊有預覽塊 |
| `@control color` | `string` | 圓形色塊 + 取色器，另有文本框 |
| `@control textarea` | `string` | 多行文本 |
| `@control html` | `string` | 富文本編輯器（見下方說明） |
| `@control number` | `number` | 數字框，可選參數 `min`、`max`、`step` |
| `@control range` | `number` | 滑塊 + 數字輸入框。`min` 和 `max` 必填，`step` 可選 |
| `@control radio` | 字面量聯合 | 單選按鈕，代替下拉選擇 |
| `@control checkbox` | `boolean` | 復選框，代替開關 |

- 注釋要單獨寫一行，緊挨在 prop 上方。和前一個 `{` 或 `;` 寫在同一行的注釋不會被識別。
- 標籤作用於它所在的 prop。標在數組（`string[]`、`number[]` 等）上時，作用於每一個元素；對象和數組元素內部的 prop 同樣適用。
- 參數寫成 `key=value`，用空格分隔：`@control number min=1 max=12`。標籤後面的其他文字會被當作說明忽略。只有 `number` 和 `range` 有參數（`min`、`max`、`step`）。
- `step` 默認是 1，所以小數範圍需要寫：`@control range min=0 max=1 step=0.01`。
- `radio` 適合選項少而且文字短的情況，選項很多時下拉更好用。`checkbox` 只是外觀不同：當標籤讀起來是一個"選擇"（如"在新標籤頁打開"）時用它，普通的開/關設定繼續用開關。
- 未知標籤（比如拼錯成 `@control imgae`）、標在類型不匹配的 prop 上、`range` 缺少 `min` / `max`、參數無法使用，這些都會被忽略，導出時會打印警告。
- 沒寫標籤的 prop 使用其類型的默認控件；但名稱以 `image`、`img`、`photo`、`picture`、`thumbnail`、`poster`、`avatar`、`src` 或 `color` 結尾的 `string`，仍會得到圖片或顏色控件。這是為相容舊元件保留的，新元件請顯式寫標籤。
- 標籤只是普通注釋，元件在頁面里執行時不受任何影響。

### 標題與提示文字

側邊欄里的標題默認由 prop 名稱產生（`heroImage` 變成 "Hero Image"）。再有兩個標籤可以改變編輯器里顯示的內容，它們適用於任何 prop，有沒有 `@control` 都可以：

| 標籤 | 作用 |
| :--- | :--- |
| `@label 文字` | 替換由 prop 名稱產生的標題。數組和對象則是其側邊欄面板的標題。只取第一行 |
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
- 字串、數字列表裡的緊湊元素不顯示提示文字。

> **關於 `textarea` 與換行：** 編輯器會把換行保存在值里，但 HTML 會把換行折疊成空格。輸出該值的元素需要加 `white-space: pre-line`（Tailwind 寫法為 `whitespace-pre-line`，要帶上 Site 前綴，例如 `mkl:whitespace-pre-line`），否則多行文本會顯示成一行。例如在 `style.css` 里：`.mkl-parallax__body { white-space: pre-line; }`。

> **關於 `html`：** 編輯器把 HTML 以字串保存，範本需要把它當作標記輸出，例如 `<div dangerouslySetInnerHTML={{ __html: body }} />`，否則會被當作文本轉義。

> **關於 `icon`：** 屬性把 SVG 程式碼當作字串保存，範本需要把它當作標記輸出，例如 `<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />`。如果希望圖標跟隨文字顏色，SVG 里用 `fill="currentColor"`（或 `stroke="currentColor"`）。預覽塊是把 SVG 當作圖片畫出來的，所以始終顯示為黑色，並且不會執行腳本。只粘貼來源可信的 SVG，因為它會原樣輸出到頁面里。

> **關於 `video`：** 屬性只保存 URL，範本里需要自己用 `<video>` 元素輸出；如果視頻需要封面圖，再單獨用一個 `@control image` 的 prop。

## 13.4 常見問題

<details>
<summary>👉 [點擊展開]</summary>

- 每次只能導出一個 Site。如需導出多個 Site，請分別執行命令。
- 修改元件後，需要重新執行導出命令，並重新安裝或覆蓋 WordPress 中的外掛，改動才會生效。

</details>


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)
