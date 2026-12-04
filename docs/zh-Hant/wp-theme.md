# [補充] WordPress 佈景主題

`npm run export:wp-theme -- [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

這是一種採用「區塊佈景主題」（Block Theme）架構的佈景主題（類似於 Twenty Twenty-Five），包含 `style.css`、`theme.json`、`templates/`、`parts/`、`patterns/`、`functions.php`、`readme.txt` 和 `screenshot.png` 等檔案，其頁面內容可透過 WordPress 的 **Customizer（外觀自訂）面板**進行編輯。

## 資料流程

在執行時期，PHP 會讀取 `data/project.json`，並為每個頁面註冊一個「面板」（Panel），為每個區塊實例註冊一個「區段」（Section），並為每個屬性註冊一個「設定」（Setting，命名格式為 `mkl_x[page][block][attr]`）以及對應的「控制項」（Control）。

渲染流程如下：

* **自訂器預覽（Customizer Preview）** – PHP 輸出已匯出的頁面。`assets/js/customizer-preview.js` 會利用該頁面本身的範本（透過 HTML 編輯器的 `rerenderBlock()` 方法）重新渲染發生變更的區塊，並儲存一份頁面渲染後的快照。
* **發佈（Publish）** – 快照會透過 `makelier-snapshot` 訊息傳送至面板，並與相關屬性一同儲存於選項 `<prefix>_html__<slug>` 中（此選項不會自動載入）。
* **前端（Front end）** – PHP 會輸出該快照；若尚未進行任何編輯，或快照屬於舊版本的匯出資料，則會改為輸出原始匯出的頁面。