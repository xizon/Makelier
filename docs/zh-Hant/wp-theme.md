# [補充] WordPress 佈景主題

`npm run mkl -- export:wp-theme [site] [--no-build]` → `sites/<site>/dist-wp-theme/<slug>/`

這是一種採用「區塊佈景主題」（Block Theme）架構的佈景主題（類似於 Twenty Twenty-Five），包含 `style.css`、`theme.json`、`templates/`、`parts/`、`patterns/`、`functions.php`、`readme.txt` 和 `screenshot.png` 等檔案，其頁面內容可透過 WordPress 的 **Customizer（外觀自訂）面板**進行編輯。

## 資料流程

在執行時期，PHP 會讀取 `data/project.json`，並為每個頁面註冊一個「面板」（Panel），為每個區塊實例註冊一個「區段」（Section），並為每個屬性註冊一個「設定」（Setting，命名格式為 `mkl_x[page][block][attr]`）以及對應的「控制項」（Control）。

渲染流程如下：

* **自訂器預覽（Customizer Preview）** – PHP 輸出已匯出的頁面。`assets/js/customizer-preview.js` 會利用該頁面本身的範本（透過 HTML 編輯器的 `rerenderBlock()` 方法）重新渲染發生變更的區塊，並儲存一份頁面渲染後的快照。
* **發佈（Publish）** – 快照會透過 `makelier-snapshot` 訊息傳送至面板，並與相關屬性一同儲存於選項 `<prefix>_html__<slug>` 中（此選項不會自動載入）。
* **前端（Front end）** – PHP 會輸出該快照；若尚未進行任何編輯，或快照屬於舊版本的匯出資料，則會改為輸出原始匯出的頁面。

## 頁面與「文章頁」

啟用主題時，會為每個匯出頁面建立一個同 slug 的 WordPress 頁面，並把匯出的首頁設為靜態首頁。同時會建立一個
**Blog** 頁面，並將它設為**文章頁**（設定 > 閱讀），讓部落格有自己的 URL。slug 為 `blog`；若已有匯出頁面
佔用，則依序使用 `posts`、`news`、`articles` 中第一個未被佔用的。已存在的頁面不會被修改，你自己設定的文章頁也會保留。

## 多語言

主題以英文撰寫，所有可見文字都是 `__( 'text', '<slug>' )`，並依 WordPress 主題手冊的做法，用
`load_theme_textdomain()` 指向主題的 `languages/` 目錄（`Domain Path: /languages`）。預設不內建任何語言。

翻譯方法：把 `languages/<slug>.pot` 複製為 `languages/<locale>.po`（如 `zh_TW.po`），用 Poedit 或 Loco Translate
翻譯，並在同目錄儲存 `<locale>.mo`。`.pot` 每次匯出時根據主題的 PHP 檔案自動產生。

## `data/pages/<slug>.html`

匯出的頁面內容使用 Makelier 內建的 HTML 格式化器（與 Site 建置相同）格式化，方便閱讀與 diff。
如需關閉，在 `makelier.config.ts` 中設定 `build.html.beautify: false`。



## 範本與範本部件（data-slot）

帶 `data-slot` 的頁面（文章頁、彙整頁、404、頁首頁尾等）會被編譯為 `templates/` 和 `parts/`，見 [語意化 Slot](./slots.md)。
