# \[附加說明\] 語意化 Slot：把頁面匯出為 WordPress 範本

Makelier 可以把 `pages/` 裡 SSR 渲染後的 HTML，按 `data-slot` 編譯成 WordPress 區塊主題的 **範本（templates/）和範本部件（parts/）**，用來做文章頁、歸檔頁、搜尋頁、404、頁首頁尾等動態頁面。

- 編譯器在 `core/engines/semantic-html/`，不是 WordPress 專屬。WordPress 的 slot 函式在 `targets/wp/`，以後匯出 Shopify 只需新增 `targets/shopify/`（自己的 `slots.ts` 和 `routes.json`）。
- 匯出命令不變：`npm run mkl -- export:wp-theme <site>`。
- 不使用 `data-slot` 的頁面，行為和以前完全一樣（Customizer 可編輯的頁面）。

## 1. 頁面資料夾 → WordPress 範本（路由表）

預設路由表：`core/engines/semantic-html/targets/wp/routes.json`。`pages/` 的資料夾名按下表匹配：

### 常用範本

| 資料夾 | 生成檔案 | 用途 |
|---|---|---|
| `default` | `templates/index.html` | 所有範本的最終兜底；沒有更具體的範本時都用它。可當作文章列表首頁 |
| `front-page` | `templates/front-page.html` | 網站首頁，優先順序最高。沒有 `data-slot` 時仍是 Customizer 可編輯的靜態首頁 |
| `blog` | `templates/home.html` | 文章列表首頁（“設定 > 閱讀”裡的文章頁） |
| `page` | `templates/page.html` | 所有普通頁面的通用範本 |
| `page-{slug}` | `templates/page-{slug}.html` | 某一個頁面的專用範本，如 `page-about` |
| `single` | `templates/single.html` | 文章詳情頁 |
| `archive` | `templates/archive.html` | 文章歸檔頁；分類、標籤、作者、日期沒有各自範本時也用它 |
| `category` | `templates/category.html` | 分類歸檔頁 |
| `tag` | `templates/tag.html` | 標籤歸檔頁 |
| `author` | `templates/author.html` | 作者歸檔頁 |
| `search` | `templates/search.html` | 搜尋結果頁 |
| `404` | `templates/404.html` | 頁面不存在 |
| `parts-{slug}` | `parts/{slug}.html` | 公共部件，如 `parts-header`、`parts-footer`；範本會自動引用頁首頁尾 |

### 很少需要寫的範本

大多數站點不需要這些；沒寫時 WordPress 會按範本層級退回上面的常用範本。

| 資料夾 | 生成檔案 | 用途 |
|---|---|---|
| `single-{slug}` | `templates/single-{slug}.html` | 某個自定義文章型別（如 `product`）的詳情頁 |
| `archive-{slug}` | `templates/archive-{slug}.html` | 某個自定義文章型別的歸檔頁 |
| `category-{slug}` / `tag-{slug}` / `author-{slug}` | 同名 `.html` | 某一個具體分類 / 標籤 / 作者的專用範本 |
| `singular` | `templates/singular.html` | 文章頁和普通頁面共用的兜底，有 `single` / `page` 時不會用到 |
| `taxonomy` / `taxonomy-{slug}` | 同名 `.html` | 自定義分類法（如“產品分類”）的歸檔頁 |
| `date` | `templates/date.html` | 按年 / 月 / 日瀏覽的歸檔頁，沒寫時退回 `archive` |
| `attachment` | `templates/attachment.html` | 媒體庫裡圖片或檔案自己的詳情頁。目前沒有專門的附件 slot，只能用 `title`、`content`、`image` 等通用 slot |
| `privacy-policy` | `templates/privacy-policy.html` | “設定 > 隱私”裡指定的隱私政策頁，優先於 `page` |

更詳細的範本層級見 WordPress 官方文件：[Template Hierarchy](https://developer.wordpress.org/themes/basics/template-hierarchy/)。

匹配規則：先匹配固定名稱，再匹配帶 `{slug}` 的規則（字首更長的優先）。

### 沒有匹配到的資料夾

沒有匹配時沿用原來的規則：`pages/terms/` → `templates/page-terms.html`。

### 走 Customizer 還是走編譯器？

匹配結果只決定**檔名**；是否走編譯器由內容決定：

| 頁面 | 處理方式 |
|---|---|
| 目標是 `page-*` 或 `front-page`，且 **沒有** `data-slot` | 和以前一樣：WordPress 頁面，在 Customizer 裡編輯 |
| 目標是 `page-*` / `front-page`，且 **有** `data-slot` | 編譯為範本（slot 是動態內容，無法在 Customizer 編輯） |
| 其它所有（`single`、`archive`、`404`、`parts-*`、`default`…） | 總是編譯為範本；沒有 slot 的部分原樣保留 |

### 自定義對映：`wp-theme-map.config.json`

放在 Site 根目錄（和 `site.json` 同級）。它和預設表**合併**：同名 key 覆蓋預設值，`null` 刪除預設值。

```json
{
  "static-{slug}": { "template": "templates/page-{slug}.html" },
  "404": { "template": "templates/404.html" },
  "tag": null,
  "$autoParts": true
}
```

- `{slug}` 只能用在以 `-{slug}` 結尾的 key 裡；`template` 必須是 `templates/*.html` 或 `parts/*.html`。
- 以 `$` 開頭的是設定：`$autoParts`（是否自動加頁首頁尾，預設 `true`）、`$enabled: false`（整體關閉編譯器）、`$slotAttribute`（改屬性名，預設 `data-slot`）。
- 兩個資料夾對映到同一個檔案會報錯。

## 2. 寫法

```html
<main data-slot="archive">
  <section class="archive-list" data-slot="posts per:12 layout:grid-4">
    <article class="card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image" alt="" src="..."></a>
      <h3 data-slot="title">標題</h3>
      <div data-slot="excerpt">摘要</div>
      <span data-slot="date format:Y-m-d">2026-12-22</span>
    </article>
  </section>
  <div data-slot="pagination type:numbers"><ul><li>1</li></ul></div>
</main>
```

規則：

1. 沒有 `data-slot` 的元素原樣輸出（包成 Custom HTML 區塊）。
2. 內部有 slot 的元素保留標籤和 class（`div/section/article/main/header/footer/aside` 變成 Group 區塊；`ul/nav/form` 等變成原始標籤包住內部的塊）。
3. 帶 `data-slot` 的元素被對應的區塊替換，裡面的靜態內容（示例文字、圖片）丟棄。
4. 迴圈（`posts`、`comments`）只取**第一個** `post` / `comment` 作為範本，其餘忽略。
5. 範本預設自動加 `header`、`footer` 兩個 template-part；頁面裡寫了 `data-slot="part name:..."` 就不再自動加。
6. `data-block-id` 等編輯器標記會被移除。

### 語法

`data-slot="名稱 key:value 標誌"`。值含空格要加引號：`more:"閱讀全文"`。只按第一個 `:` 拆分，所以 `format:H:i`、`ratio:16/9` 可用。

### 出錯

未知 slot、未知參數、非法取值、位置不對，都會在編譯期**紅色報錯**並中斷匯出，一次列出全部問題，並給出 “Did you mean …” 提示。目標不支援的參數（如 WordPress 的 `comments per`）只給**黃色警告**。

## 3. WordPress Slot 列表

### 區域

| Slot | 說明 |
|---|---|
| `archive` `single` `page` | 範本主區域標記，只保留元素本身 |
| `part name:header` | 引用範本部件 `parts/header.html` |

### 迴圈與分頁

| Slot | 參數 | 對應區塊 |
|---|---|---|
| `posts` | `id` `per` `orderBy`(date/title/author/modified/comment_count/menu_order/id/rand) `sortOrder`(asc/desc) `offset` `type`(文章型別) `sticky`(include/exclude/only) `inherit`(true/false) `layout`(list / grid-N) `page`(none/numbers/prev-next/both) | `query` + `post-template` |
| `post` | — | `posts` 裡重複的那一項（必須） |
| `pagination` | `for`(對應 `posts` 的 id) `type`(numbers/prev-next/both) `arrow`(none/arrow/chevron) | `query-pagination`（在 `comments` 內則為 `comments-pagination`） |
| `no-results` | — | `query-no-results` |
| `archive-title` | `type`(archive/search) `prefix` | `query-title` |
| `term-description` | — | `term-description` |

**`inherit`**：歸檔、分類、標籤、作者、搜尋、首頁、`default` 等範本裡預設 `true`（沿用 WordPress 主查詢，所以會跟隨當前分類/搜尋詞）；其它範本預設 `false`。`inherit:true` 時 `per` 不能寫進區塊，主題會透過 `pre_get_posts` 把它應用到主查詢（最具體的範本優先）。

**分頁怎麼和 `posts` 關聯**：兩種寫法，都可以：

- **分開寫**（推薦）：放一個 `data-slot="pagination"`，位置隨意。它預設關聯到包含它的迴圈，其次是它前面最近的 `posts`，也可以用 `for:` 指定（`posts id:a` + `pagination for:a`）。編譯器會把 `posts` 和 `pagination` 所在的同級範圍整個包進同一個查詢區塊，所以 `posts` 元素本身的佈局（如 grid）不受影響。
- **合併寫**：`posts page:numbers`，分頁區塊直接加在文章列表後面。
- 兩者同時存在時，以單獨的 `pagination` 為準，並給出警告。

### 文章欄位

| Slot | 參數 | 對應區塊 |
|---|---|---|
| `title` | `link` | `post-title`（`h1`–`h6` 決定級別） |
| `permalink` | — | 包住 `title` 或 `image` 時讓它帶連結；內部沒有 slot 時為 `read-more`（文字取元素內的文字） |
| `excerpt` | `length` `more` | `post-excerpt` |
| `content` | — | `post-content` |
| `image` | `ratio`(16/9) `size` `fit`(cover/contain) `link` | `post-featured-image` |
| `date` | `format`(PHP 日期格式) `type`(published/modified) `link` | `post-date`（評論裡為 `comment-date`） |
| `author` | `avatar` `size` `bio` `byline` `link` | `post-author`（評論裡為 `comment-author-name`，`avatar:true` 時帶頭像） |
| `author-name` `author-bio` `avatar` | `link` `size` | `post-author-name` / `post-author-biography` / `avatar` |
| `terms` | `taxonomy`(預設 category；`tag` = post_tag) `separator` `prefix` `suffix` | `post-terms`（WordPress 總是輸出連結，`type:text` 會警告） |
| `comments-count` `comments-link` | — | `post-comments-count` / `post-comments-link` |
| `prev-post` `next-post` | 元素裡的文字作為 label；內部放 `prev-post-title` / `next-post-title` 表示顯示標題 | `post-navigation-link` |

### 評論

| Slot | 說明 |
|---|---|
| `comments` | `page`(同上)；`per` `order` `asc` `desc` 在 WordPress 由 設定 > 討論 控制，寫了會警告 |
| `comment` | 重複的那一項；省略時取第一個 `li` |
| `comments-title` | `comments-title` 區塊 |
| `comment-content` `comment-reply` `comment-edit` | 只能在評論項內 |
| `comment-form` | WordPress 預設評論表單（裡面寫的 HTML 不使用）。放在評論項裡面時會被移到所有評論之後，並給出警告 |

### 站點

`site-title`(`link`)、`site-tagline`、`site-logo`(`width` `link`)、`nav`(`overlay`: never/mobile/always)、`search-form`(`label` `button` `placeholder`)。

## 4. 注意事項

- **和 shadcn/ui 等庫的衝突**：這些庫也會輸出 `data-slot="card"` 之類的屬性。編譯器遇到未知 slot 會報錯，所以這類頁面請在對映檔案裡用 `$slotAttribute` 改成別的屬性名（例如 `data-mkl-slot`）。
- 靜態部分在範本裡是 Custom HTML 區塊，其中的圖片、連結會在渲染時由主題轉換為主題 URL / 頁面連結。
- `post-template` 由 WordPress 輸出 `ul > li`；如果你的列表外層是 `ul`/`ol`，會被合並進去；其它情況請給 `.wp-block-post-template` 清除預設列表樣式。
- 範本頁面的 CSS / JS 會在對應範本（和所有 `parts-*`）被使用時自動載入。

## 5. 新增 Slot

1. 在 `core/engines/semantic-html/targets/wp/slots.ts` 裡寫一個函式並加入 `wpSlots`（函式名就是 slot 名，參數寫在 `spec.args` 裡，帶型別檢查）。
2. 在本文件對應表格裡補一行。
3. 加一個測試（`tests/semantic-html/compile-wp.test.ts`）。

新增目標（如 Shopify）：複製 `targets/wp/` 為 `targets/shopify/`，替換 `slots.ts`、`routes.json` 和 `index.ts` 裡的 `wrapStatic` / `structural` / `wrapLoop` / `partReference`。
