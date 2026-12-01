# \[補充\] 樣式規範速查

優先使用 Tailwind 工具類。只有當工具類無法滿足需求，或元件需要專屬選擇器、複雜動畫和特殊視覺效果時，才編寫自定義 CSS。

## 前綴規則

每個 Site 的 Tailwind 前綴以 `src/styles/tailwind.css` 中的設定為準。默認前綴是 `mkl`，以下示例均以此為例。

- **`mkl:` 只用於 Tailwind 工具類**：`mkl:flex`、`mkl:hover:bg-black`。
- **`mkl-` 用於自定義 class 和 ID**：`mkl-primary-menu`、`mkl-primary-menu__link`、`#mkl-primary-menu`。
- 如果 Site 使用了其他前綴，必須使用實際設定值，不要硬編碼 `mkl`。
- 自定義名稱應包含元件或頁面的命名空間；新程式碼統一優先使用“前綴 + 橫線”的形式。

## 示例

```tsx
<nav className="mkl:flex mkl:items-center mkl-primary-menu" id="mkl-primary-menu">
    <a className="mkl-primary-menu__link">Home</a>
</nav>
```

```css
.mkl-primary-menu {
    .mkl-primary-menu__link {
        color: white;

        &:hover {
            color: #a78bfa;
        }
    }
}
```

```ts
const menu = element.querySelector('.mkl-primary-menu');
const link = menu?.querySelector('.mkl-primary-menu__link');
```

自定義名稱不包含冒號，因此 CSS 和 JavaScript 選擇器都不需要轉義。

## 推薦規則

1. 編寫樣式前先讀取目標 Site 的 `tailwind.css`，不要假設前綴一定是 `mkl`。
2. 普通佈局、間距、字體、顏色和響應式狀態優先使用 Tailwind 工具類。
3. 元件或頁面專屬樣式、JavaScript 查詢鈎子使用帶前綴的自定義 class。
4. 選擇器應限定在元件或頁面範圍內，避免 `.container`、`.title`、`#content` 等通用名稱。
5. 新建自定義 class 和 ID 時不要使用冒號；冒號專門留給 Tailwind 工具類。

## 舊程式碼中的冒號命名

只有維護舊程式碼或相容既有命名時，才保留冒號式自定義名稱。選擇器中必須轉義冒號：

```css
/* CSS：一個反斜槓 */
.mkl\:legacy-menu { }
```

```ts
// JavaScript 字串：兩個反斜槓
element.querySelector('.mkl\\:legacy-menu');
```
