
# 13. 在 WordPress 中使用 Block

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)


Site 里的元件可以導出為 WordPress Gutenberg 外掛，在區塊編輯器中以 Block 的形式使用。

> 目前僅支援導出**單個 Site**，不支援 `all`。


## 13.1 通過命令導出（推薦）

> 導出的包會放到 `dist-wp-blocks` 目錄中.

指定 Site：
```bash
npm run mkl -- export:wp-blocks my-site
```

## 13.2 在 WordPress 中使用

1. 執行上面的導出命令，產生該 Site 的 Gutenberg 外掛。
2. 將產生的外掛安裝到 WordPress（在後台「外掛 → 安裝外掛 → 上傳外掛」中上傳，或直接放入 `wp-content/plugins/` 目錄）。
3. 在「外掛」頁面啓用該外掛。
4. 編輯文章或頁面，在區塊編輯器中點擊「+」，搜索元件名稱，即可插入對應的 Block。

## 13.3 屬性與編輯器控件

元件 `Template` 的每個 prop 都會成為 Block 的一個屬性，側邊欄里的控件由 prop 的 TypeScript 類型決定。想換成其他控件（圖片上傳、取色器、滑塊等），或者設定標題和提示文字，在 prop 的 JSDoc 注釋里加上 `@control`、`@label`、`@help` 標籤即可。

這些標籤與 HTML 編輯器共用，因此統一寫在一處：[屬性與編輯器控件](./editor-controls.md)。

## 13.4 常見問題

<details>
<summary>👉 [點擊展開]</summary>

- 每次只能導出一個 Site。如需導出多個 Site，請分別執行命令。
- 修改元件後，需要重新執行導出命令，並重新安裝或覆蓋 WordPress 中的外掛，改動才會生效。

</details>


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)
