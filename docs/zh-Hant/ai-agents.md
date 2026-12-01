
# 4. 使用 AI Agent


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

系統內建了 Agent，Cursor、Codex 等工具打開專案時會自動識別。

> 剛接觸專案？可以直接從這裡開始：專案自帶 `product-elegant`，Agent 也可以幫你創建新的 Site、元件和頁面。如果想自己創建 Site，請參考 [6. 新建 Site](./creating-a-site.md)。

## 4.1 工作範圍：一次任務，一個 Site

Agent 的主要作用域和責任區是“Site 內部”——即在已經創建好的特定 Site 目錄（sites/<site-name>/）里，根據開發需求去檢索元件、復用跨站點資源、編寫頁面結構、開發互動元件以及維護對應的索引檔案。

| 專案情況 | 是否需要指定 Site |
| :--- | :--- |
| `sites/` 下只有一個 Site | 不需要，Agent 自動使用它 |
| 有多個 Site | 建議在需求中寫明 Site 名；未說明時，Agent 會先詢問，不會猜測 |

## 4.2 使用步驟

**1. 產生 Site 索引**

首次使用前，先建置目標 Site，產生該 Site 的索引檔案：

```bash
npm run build -- {your_site_name}
```

```text
sites/{your_site_name}/
├── component-index.json   # 元件索引，供 Agent 檢索和復用
└── page-index.json        # 頁面索引，供 Agent 瞭解頁面結構
```

索引按 Site 獨立產生。新增或修改元件、頁面後會重新產生，Agent 在驗證階段執行建置時會一並更新，無需手動維護。如果索引缺失或過期，Agent 也會自行重新建置。

**2. 用自然語言下達任務**

假設專案中包含多個獨立 Site：

```text
└── sites/
    ├── product-showcase/
    └── portfolio/
```

在指定的 Site 內新增元件和頁面：

> 請在 product-showcase Site 中新增一個 pricing-cards 元件，設計為三列價格卡片，進入視口後依次出現。然後新增 pricing 頁面，使用已有的 primary-menu 和新創建的 pricing-cards 元件，頁面風格與當前 Site 保持一致。HTML的樣式請使用 tailwind 的工具類內嵌。

復用其他 Site 的元件或資源：

> 請在 portfolio Site 新增 contact 頁面，復用 product-showcase 中的 primary-menu 元件，其餘內容在 portfolio 內新建。

元件比較簡單時，可以要求更輕量的結構：

> 請在 portfolio Site 新增一個 promo-badge 元件，它體量很小且是靜態的，請使用行內 `style={{ ... }}`，不需要單獨的 style.css 和 controller.ts。

默認情況下，Agent 會遵循推薦的三層結構（Template / Controller / Style）；當你明確提出，或元件本身很簡單且是靜態時，它會改用行內樣式（不帶 `style.css`，靜態元件也不帶 `controller.ts`）的寫法。

如果你只有1個站點，你可以這樣說：

> 請在默認站點中...。


## 4.3 Agent 的互動

跨 Site 復用通過 @/site/<site>/components/<component> 引用，不會複製檔案。如果復用的元件需要改動，Agent 會詢問你：

> 修改來源元件（所有引用它的 Site 都會受影響），還是在當前 Site 創建本地變體。

---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)