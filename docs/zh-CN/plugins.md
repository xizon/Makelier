# \[附加说明\] 导出插件

所有 `export:*` 命令都是项目根目录 `plugins/` 下的插件。Core 只保留 `dev`、`build`、`preview`。把一个文件夹放进 `plugins/`，它声明的命令就会自动出现在 CLI 和帮助里，无需修改任何注册代码。

| 命令 | 插件目录 |
|---|---|
| `export:html-ed` | `plugins/html-ed/` |
| `export:react` | `plugins/react/` |
| `export:wp-blocks` | `plugins/wp-blocks/` |
| `export:wp-theme` | `plugins/wp-theme/` |

> 所有插件命令都通过统一入口 `mkl` 调用，无需再修改 `package.json`：
>
> ```bash
> npm run mkl -- help                      # 列出所有命令（含插件）
> npm run mkl -- export:my-exporter my-site
> ```

## 目录结构

```
plugins/my-exporter/
├── makelier.plugin.json   # 清单（必需）
├── cli.ts                 # 导出 run(context)（必需）
├── index.ts               # 插件的公开 API
└── ...
```

## 清单 `makelier.plugin.json`

字段见 `plugins/plugin.schema.json`，示例见英文文档 `docs/en/plugins.md`。要点：

- `kind` 目前只能是 `"exporter"`。
- 命令名必须是 `export:<名称>`，不可重复，也不能覆盖 Core 命令。
- `compat.makelier` **必填**，会与根目录 `package.json` 的 `version` 比对。支持 `>=1.3.5`、`^1.3.5`、`~1.3.5`、`>=1.3.0 <2.0.0`、`a || b`。允许前导零（`1.3.05` 等同 `1.3.5`）。
- `options`：用于声明各项标志（flag），格式应为 `--name`（布尔型）或 `--name=<value>`（仅限小写字母、数字和 `-` 符号）。 
若清单（manifest）中出现其他格式（例如 `--name <value>` 或 `-n`），则**整个插件将被忽略**，并会发出警告。 
在运行时，若使用了未声明的标志，系统将报错“Unknown option”（未知选项）。
- `requires`：用于列出其他插件的 ID；这些插件必须存在且有效，否则当前插件将被忽略。
- `allowAll: true` 才允许 `npm run mkl -- export:x all`。

清单无效、版本不兼容或缺少依赖的插件会**被跳过并给出警告**，不影响其他插件。

## `cli.ts`

导出 `run(ctx)`。`ctx` 包含 `command`、`sites`（Core 已解析）、`flags`、`values`、`projectRoot`、`runBuild`。仅当插件的命令被执行时才会加载该模块。

## 测试

插件的测试放在自己目录下：`plugins/<id>/__tests__/*.test.ts`，`vitest.config.ts` 会自动收集。

```bash
npm run test:core                                   # 全部（Core + 所有插件）
npm run test:plugin                                 # 仅所有插件
npx vitest run --config vitest.config.ts plugins/wp-theme   # 单个插件
```

`core/block-editor/` 是多个插件共用的代码，不属于任何单个插件，所以它的测试放在 `tests/block-editor/`。删除某个插件目录时，它的测试也随之删除。

## 公共代码

多个导出插件共用的代码放在 `core/block-editor/`（Block 发现、属性 schema、页面渲染、project 加载、浏览器端 block DOM / runtime bridge 等）。插件可以引用 `core/`，Core 不得引用 `plugins/`。
