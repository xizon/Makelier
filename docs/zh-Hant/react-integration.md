

# 12. 在 React 專案中使用元件

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)


由於系統可以直接導出 React 應用，直接執行，你可以只使用其中的元件庫。 Site 里的元件可以復用到獨立的 React 專案中。根據使用需求，可以選擇以下兩種方式：


## 12.1 方式一：通過命令快速導出（推薦）

> 導出的包會放到 `dist-react` 目錄中.

如果只有一個 Site：
```bash
npm run mkl -- export:react
```

指定 Site：
```bash
npm run mkl -- export:react {your_site_name}
```

導出全部 Site：
```bash
npm run mkl -- export:react all
```


導出後:
```bash
cd dist-react/{your_site_name_react_app}
npm install
npm run dev
```


## 12.2 方式二：手動改裝成 React 元件（進階）

<details>
<summary>👉 [點擊展開]</summary>

如果希望元件更自然地融入 React 專案，可以只復用原元件的互動控制器和樣式，再將 `template.tsx` 改寫為 React 元件。

### 步驟

**1. 複製檔案 `controller.ts` 和 `style.css`.**
**2. 把 `template.tsx` 改寫成 React 元件**

引入 `controller.ts`，給根節點添加 `ref`，保留原來的 `className`，並在 `useEffect` 中調用 `mount`：

```tsx
import { useEffect, useRef } from 'react';
import { mount } from './controller';
import './style.css';

export function App() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const cleanup = mount(ref.current);

        return () => {
            cleanup?.();
        };
    }, []);

    return (
        <div ref={ref} className="mkl-pricing-cards">
            <h2>
                {`<!-- Comment Here -->`}
                <span>Hello World</span>
            </h2>
        </div>
    );
}
```

</details>

## 12.3 常見問題

<details>
<summary>👉 [點擊展開]</summary>

- 元件掛載只能在 `useEffect` 中進行，不能在渲染階段調用。Next.js 需要在檔案頂部添加 `'use client'`。
- 開發環境的 StrictMode 會執行「掛載 → 清除 → 再掛載」，這是正常現象，前提是 `controller.ts` 返回了完整的清除函數。
- `controller.ts` 中 `import` 的庫（如 `three`、`gsap`）需要在目標專案中安裝。
- 元件 `manifest.json` 中聲明的 `assets` 通常需要放到目標 Site 的 `public/` 目錄下。

</details>


---


[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)