

# 7. 新增元件

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

每個 Site 都可以擁有自己的元件庫。元件統一放在該 Site 的 `src/components/` 目錄下。

元件目錄推薦由 6 個檔案組成：

```sh
{your_component}/
├── template.tsx    
├── controller.ts   
├── style.css       
├── index.ts         
├── manifest.json    
└── examples.md    
```

> 💡 下面的結構（Template / Controller / Style）是**強烈推薦**的元件組織方式，但**並非強制**。簡單元件可以省略 `style.css`（靜態元件還可省略 `controller.ts`）並使用行內樣式，詳見 [7.3 靈活寫法](#73-靈活寫法)。

## 7.1 方式一：通過命令快速創建（推薦）

使用 CLI 命令創建元件：

```bash
npm run create:component -- "My Component" --site my-site
```

也可以指定 Tailwind CSS Prefix：

```bash
npm run create:component -- "My Component" --site my-site --prefix myprefix
```

命令會產生完整的三層結構。創建之後，你可以按 [7.3 靈活寫法](#73-靈活寫法)的說明省略 `style.css`（靜態元件還可以省略 `controller.ts`）。


## 7.2 方式二：手動創建（進階）

如果你不想通過命令一鍵初始化檔案，可以按步驟創建這些檔案。章節內容也包含了每個檔案的詳細說明和注意細節。

<details>
<summary>👉 [點擊展開]</summary>

### 步驟

**1. 創建目錄**

在 `sites/{your_site_name}/src/components/` 下新建元件目錄，目錄名使用 kebab-case（如 `pricing-cards`）。

```text
sites/{your_site_name}/src/components/{your-component}/
```

**2. 編寫樣式 `style.css`**

自定義 class 使用 Site 設定的前綴加橫線（例如 `mkl-pricing-cards`）；冒號形式只留給 Tailwind 工具類。命名示例和選擇器規則請參閱[樣式規範速查](./style-conventions.md)。

```css
.mkl-pricing-cards {
    position: relative;
}

.mkl-pricing-cards__title {
    font-size: 2rem;
}

.mkl-pricing-cards:hover {
    opacity: 0.9;
}
```



**3. 編寫範本 `template.tsx`**

```tsx
import './style.css';

declare namespace JSX {
    interface Element {
        type: unknown;
        props: Record<string, unknown>;
    }

    interface ElementChildrenAttribute {
        children: {};
    }

    interface IntrinsicElements {
        [element: string]: Record<string, unknown>;
    }
}

export function Template({
    children,
    customAttr1 = 0.4,
    customAttr2 = '50vh',
}: {
    children?: JSX.Element;
    customAttr1?: number;
    customAttr2?: number | string;
}) {
    return (
        <div
            className="mkl-pricing-cards"
            data-custom-attr1={customAttr1}
            data-custom-attr2={customAttr2}
        >
            {`<!-- Comment Here -->`}
            {children}
        </div>
    );
}
```

> `mkl-pricing-cards` 是使用 Site 前綴的自定義類名。如果 Site 使用其他前綴，請相應替換 `mkl`。詳見[樣式規範速查](./style-conventions.md)。

> 需要導出到 WordPress 或 HTML 編輯器？prop（圖片地址、顏色、數值範圍等）可以用 `/** @control image */` 這樣的 JSDoc 標籤指定編輯器控件，詳見 [屬性與編輯器控件](./editor-controls.md)。


> **WordPress 主題範本**：元件的 `template.tsx` 裡可以使用 `data-slot`，規則見 [語意化 Slot](./slots.md)。


**4. 編寫互動 `controller.ts`**

只處理該元件根節點內的互動，並返回清除函數，撤銷所有創建的監聽器、動畫和觀察者：

```ts
export function mount(element: HTMLElement | null): (() => void) | void {
    if (element === null) return;

    const observer = new ResizeObserver(onResize);
    observer.observe(element);

    return () => observer.disconnect(); // 撤銷上面創建的一切
}
```

**5. 補充資訊 `manifest.json`**

| 屬性 | 類型 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `name` | `string` | ✅ | 元件名稱（需與元件目錄名一致） |
| `version` | `string` | - | 元件版本號 |
| `type` | `string` | ✅ | 固定為 `"component"` |
| `description` | `string` | - | 元件功能描述說明 |
| `dependencies` | `object` | - | 元件 JS 依賴庫清單（如 `gsap`、`three` 等及對應版本號） |
| `assets` | `string[]` | - | 元件用到的靜態資源路徑列表（建置時需確保複製到目標 Site 的 `public/`） |

```json
{
    "name": "my-component-name",
    "version": "1.0.0",
    "type": "component",
    "description": "Description of the component.",
    "dependencies": {
        "gsap": "^3.15.1",
        "three": "^0.177.0"
    },
    "assets": [
        "./assets/models/test.glb",
        "./assets/images/bg.jpg"
    ]
}
```

**6. 元件入口檔案 `index.ts`**

```ts
export { Template as default } from './template';
```

- 元件入口將範本導出為默認導出。
- 元件將由系統自動發現和注冊。
- 外掛會讀取 `manifest.json`，獲取注冊元件名稱，並自動檢測是否存在 `controller.ts` 檔案。
- 如果存在 `controller.ts`，則將其中的 *mount* 函數注冊為元件控制器；否則，使用一個空操作（no-op）的 mount 函數，等價於 `mount(element) { if (element === null) return; return () => {}; }`。

**7. 建議附帶示例文檔 `examples.md`**

> **用途**：開發模式下自動發現所有元件，可在瀏覽器中即時看到各種用法的效果。

| 章節 | 支援的標題 |
|---|---|
| Overview | `Overview`、 `概述`, `介紹`, `元件概述`, `元件介紹`, `簡介` |
| Examples | `Examples`、`示例`, `使用示例`, `示例用法`, `用法示例` |
| API Reference | `API Reference`、`API 參考`, `API 文檔`, `API 參數`, `接口說明`, `接口參數`, `參數`, `參數表`, `參數說明`, `屬性`, `屬性說明`, `元件參數`, `元件屬性` |
| Dependencies | `Dependencies`、`依賴`, `依賴項`, `依賴關係`, `外部依賴`, `元件依賴`, `專案依賴' |

````markdown
# {Component Name}

## Overview

[Briefly describe what this component does.]

## Examples

### Basic Usage

This example shows the basic usage.

```tsx
<MyComponentName />
```

### Advanced Usage

[Add this section only if the component has advanced usage examples. Write each example as a bare JSX expression in a `tsx` block: no import, no export, no placeholders.]

## API Reference

| Parameter | Type | Default | Required | Description |
|---|---|---|---|---|
| `name` | `string` | - | ✅ | Unique identification. |
| `attr` | `number` | `1` | - | Property description. |

[Replace the example parameter above with the actual component parameters.]

## Dependencies

- [Library Name](URL) - Version or usage notes
````


> **示例程式碼的寫法約定：**
>
> - `#` 只放元件名稱。
> - `## Overview` 只放元件整體介紹。
> - `## Examples` 是 Demo 區域的入口。
> - 每個 `###` 對應一個獨立 Demo。
> - 每個 `tsx` 程式碼塊是一段**純 JSX**，只寫使用方式本身，不寫 `import`、`export` 和函數包裝。
> - 元件名使用**目錄名的 PascalCase**（如 `pricing-cards` 對應 `PricingCards`），不要自己起別名。
> - 多個並列元素用 `<>...</>` 包裹，不要用 `...` 或注釋做佔位，子內容寫最小的真實內容。
> - 只寫元件真實支援的 props，不要虛構。



**8. 在頁面中使用**

元件創建完成後，可以在同一個 Site 的頁面中引入和使用。具體操作參考[新增頁面](#8-新增頁面)。

</details>

## 7.3 靈活寫法

對於需要長期維護、跨 Site 復用或由 AI Agent 參與開發的元件，我們**強烈推薦**三層結構（Template / Controller / Style）：它讓結構、行為、樣式各自獨立，也是 CLI 默認產生的結構。

但它是**推薦實踐，而不是硬性規則**。對於一個小徽標、一條分隔線或一個快速原型，6 個檔案可能過重，因此 Makelier 支援更輕量的寫法，請按元件的實際情況選擇。

<details>
<summary>👉 [點擊展開]</summary>


### 哪些可以省略，哪些必須保留

| 檔案 | 是否靈活 | 說明 |
| :--- | :--- | :--- |
| `template.tsx` | 必需 | 元件本體，可同時包含樣式（行內 `style={{ ... }}` 或 Tailwind 工具類）。不要在這裡寫瀏覽器端程式碼 |
| `style.css` | 可選 | 可用範本中的 `style={{ ... }}` 或 Tailwind 工具類代替 |
| `controller.ts` | 可選 | 所有瀏覽器端程式碼都寫在這裡。靜態元件可以省略（見示例一）；有互動的元件請保留 |
| `index.ts` | 保留 | 元件入口，有了它頁面才能使用 |
| `manifest.json` | 保留 | 名稱、依賴和資源資訊，同時為元件索引提供數據，便於復用和 Agent 檢索 |
| `examples.md` | 保留 | 共享元件建議保留 |

### 示例一：單檔案 + 行內樣式（靜態元件）

程式碼全部寫在 `template.tsx` 中，樣式直接用 `style` 對象寫在元素上，因此不需要 `style.css`、`controller.ts`，也不用考慮類名前綴。請記住範本在建置時會在服務端渲染，所以不要在其中寫瀏覽器端程式碼。

```text
promo-badge/
├── template.tsx
├── index.ts
└── manifest.json
```

```tsx
// template.tsx
export function Template({
    text = 'New',
    color = '#ff5a36',
}: {
    text?: string;
    color?: string;
}) {
    return (
        <span
            style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '999px',
                background: color,
                color: '#fff',
                fontSize: '0.875rem',
                fontWeight: 600,
            }}
        >
            {text}
        </span>
    );
}
```

```ts
// index.ts
export { Template as default } from './template';
```

### 示例二：帶互動的元件，行內樣式，不需要 `style.css`

樣式仍然內聯在範本中，互動邏輯則依然寫在 `controller.ts` 里。請不要把瀏覽器端程式碼混進 `template.tsx`：範本在建置時會在服務端渲染，而服務端不存在 `window` 和 `document`，會報 `ReferenceError: document is not defined` 之類的錯誤。

```text
like-button/
├── template.tsx
├── controller.ts
├── index.ts
└── manifest.json
```

```tsx
// template.tsx
export function Template({ label = 'Likes' }: { label?: string }) {
    return (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
                type="button"
                style={{ padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
            >
                {label}
            </button>
            <span data-count>0</span>
        </div>
    );
}
```

```ts
// controller.ts
export function mount(element: HTMLElement | null): (() => void) | void {
    if (element === null) return;

    const button = element.querySelector('button');
    const count = element.querySelector('[data-count]');
    let value = 0;

    const onClick = () => {
        value += 1;
        if (count) count.textContent = String(value);
    };
    button?.addEventListener('click', onClick);

    // 撤銷上面創建的所有內容
    return () => button?.removeEventListener('click', onClick);
}
```

```ts
// index.ts
export { Template as default } from './template';
```

### 示例三：範本中直接寫 Tailwind 工具類，不需要 `style.css`

如果你更喜歡工具類，可以直接寫在範本里，並使用 Site 的全局前綴（默認 `mkl`，參見 [9. 管理全局樣式](./global-styles.md)）：

```tsx
export function Template({ text = 'New' }: { text?: string }) {
    return (
        <span className="mkl:inline-block mkl:rounded-full mkl:bg-orange-500 mkl:px-3 mkl:py-1 mkl:text-sm mkl:font-semibold mkl:text-white">
            {text}
        </span>
    );
}
```

### 如何選擇

| 如果元件…… | 推薦寫法 |
| :--- | :--- |
| 需要跨 Site 復用、含互動或動畫，或會由多人 / 多個 Agent 修改 | **三層結構**（推薦） |
| 是靜態的，但需要 hover、`@media` 或 `@keyframes` | Template + `style.css` |
| 體量小且靜態 | **單檔案**，使用 `style={{ ... }}` 或 Tailwind 工具類 |
| 是帶少量互動的小元件 | 行內樣式 + 完整的 `controller.ts` |
| 只是可能隨時丟棄的原型 | 行內樣式，保留下來再補 `style.css` |

</details>



---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)