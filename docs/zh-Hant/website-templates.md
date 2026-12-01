
# 5. 下載網站範本

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)

範本模塊可以讓你發現並下載 Makelier 官方倉庫中的網站範本。

> 這裡的網站範本是指完整的、建置好的網站，不是元件的 Template 層（`template.tsx`），也不是[自定義 HTML 頁面範本](./custom-html-template.md)（`site.html`）。

每個範本都是建置後的網站（即 Site 的建置產物），經打包後下載到本地。它只包含可維護的 HTML 和靜態資源，不包含 TSX 源碼。你可以直接修改 HTML，集成到自己的專案中並部署。

> 需要安裝 Node.js（自帶 `npx`）。
>
> 如需基於 TSX 源碼開發元件、頁面和樣式，請在 Site 中進行，詳見 [1. 快速開始](../../README.zh-CN.md#1-快速開始)。

## 5.1 查看可用網站範本

```bash
npx makelier list
```

查看所有可用範本及其名稱。

## 5.2 下載網站範本

```bash
npx makelier add <template-name>
```

將 `<template-name>` 替換為你要下載的範本名稱。

例如：

```bash
npx makelier add product-elegant
```

`product-elegant` 僅為示例範本名稱，你可以使用 `npx makelier list` 列出的任意範本名稱。

## 5.3 指定下載目錄

```bash
npx makelier add <template-name> --path ./my-website
```

例如：

```bash
npx makelier add product-elegant --path ./my-website
```

所選範本會被下載到指定目錄中。

## 5.4 在本地執行範本

> **重要：請始終通過本地 HTTP 服務器執行下載的網站，不要使用 `file://` 協議直接在瀏覽器中打開 HTML 檔案。**

範本可能使用 Three.js、JavaScript ES 模塊、貼圖、模型及其他外部資源。直接打開 HTML 檔案可能會導致模塊加載、跨域（CORS）或資源加載錯誤。

下載範本後，進入其目錄並啓動本地服務器。

例如，使用 Python：

```bash
cd my-website
python3 -m http.server 8000
```

然後在瀏覽器中打開：

[http://localhost:8000](http://localhost:8000)

在終端中按 `Ctrl + C` 即可停止服務器。

Python 只是其中一種方式，任何本地靜態 HTTP 服務器都可以。

---

[🏠 返回專案主文檔](../../README.zh-Hant.md#table-of-contents)
