# \[補充\] 匯出外掛

所有 `export:*` 命令都是專案根目錄 `plugins/` 下的外掛。Core 僅保留 `dev`、`build`、`preview`。將一個資料夾放入 `plugins/`，它宣告的命令就會自動出現在 CLI 和說明文件中，無需修改任何註冊程式碼。

| 命令 | 外掛目錄 |
|---|---|
| `export:html-ed` | `plugins/html-ed/` |
| `export:react` | `plugins/react/` |
| `export:wp-blocks` | `plugins/wp-blocks/` |
| `export:wp-theme` | `plugins/wp-theme/` |

> 所有外掛命令都透過統一入口 `mkl` 呼叫，無需再修改 `package.json`：
>
> ```bash
> npm run mkl -- help                      # 列出所有命令（含外掛）
> npm run mkl -- export:my-exporter my-site
> ```

## 目錄結構

```text
plugins/my-exporter/
├── makelier.plugin.json   # 清單（必需）
├── cli.ts                 # 匯出 run(context)（必需）
├── index.ts               # 外掛的公開 API
└── ...
```

## 清單 `makelier.plugin.json`

欄位請參閱 `plugins/plugin.schema.json`，範例請參閱英文文件 `docs/en/plugins.md`。重點如下：

- `kind` 目前只能是 `"exporter"`。
- 命令名稱必須是 `export:<名稱>`，不可重複，也不能覆蓋 Core 命令。
- `compat.makelier` **必填**，會與根目錄 `package.json` 的 `version` 進行比對。支援 `>=1.3.5`、`^1.3.5`、`~1.3.5`、`>=1.3.0 <2.0.0`、`a || b`。允許前導零（`1.3.05` 等同於 `1.3.5`）。
- `options`：用於宣告各項標誌（flag），格式必須為 `--name`（布林型）或 `--name=<value>`（僅限小寫字母、數字及 `-` 符號）。
若清單（manifest）中出現其他格式（例如 `--name <value>` 或 `-n`），則**整個外掛程式將被忽略**，並發出警告。
執行時，若使用了未宣告的標誌，系統將報錯「Unknown option」（未知選項）。
- `requires`：用於列出其他外掛程式的 ID；這些外掛程式必須存在且有效，否則目前的外掛程式將被忽略。
- `allowAll: true` 才允許 `npm run mkl -- export:x all`。

清單無效、版本不相容或缺少相依外掛的外掛會**被略過並顯示警告**，不會影響其他外掛。

## `cli.ts`

匯出 `run(ctx)`。`ctx` 包含 `command`、`sites`（已由 Core 解析）、`flags`、`values`、`projectRoot`、`runBuild`。只有在執行該外掛的命令時，才會載入此模組。

## 測試

外掛的測試放在各自的目錄下：`plugins/<id>/__tests__/*.test.ts`，`vitest.config.ts` 會自動收集。

```bash
npm run test:core                                   # 全部（Core + 所有外掛）
npm run test:plugin                                 # 僅所有外掛
npx vitest run --config vitest.config.ts plugins/wp-theme   # 單一外掛
```

`core/block-editor/` 是多個外掛共用的程式碼，不屬於任何單一外掛，因此其測試放在 `tests/block-editor/`。刪除某個外掛目錄時，其測試也會一併刪除。

## 公用程式碼

多個匯出外掛共用的程式碼放在 `core/block-editor/`（Block 探索、屬性 schema、頁面渲染、project 載入、瀏覽器端 block DOM / runtime bridge 等）。

外掛可以引用 `core/`，Core 不得引用 `plugins/`。