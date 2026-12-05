# \[Additional Notes\] Exporter plugins

Every `export:*` command is a plugin in the project-root `plugins/` folder. Core only keeps `dev`, `build` and `preview`. Drop a folder into `plugins/` and its commands show up in `npm run mkl -- help` automatically. There is no registration code to edit.

| Command | Plugin folder |
|---|---|
| `export:html-ed` | `plugins/html-ed/` |
| `export:react` | `plugins/react/` |
| `export:wp-blocks` | `plugins/wp-blocks/` |
| `export:wp-theme` | `plugins/wp-theme/` |

> All plugin commands run through one generic entry, `mkl`, so `package.json` never needs editing:
>
> ```bash
> npm run mkl -- help                      # list all commands, including plugins
> npm run mkl -- export:my-exporter my-site
> ```

## Layout

```
plugins/my-exporter/
├── makelier.plugin.json   # manifest (required)
├── cli.ts                 # exports run(context)  (required)
├── index.ts               # public API of the plugin
└── ...
```

## Manifest

```json
{
  "$schema": "../plugin.schema.json",
  "id": "my-exporter",
  "name": "My Exporter",
  "version": "0.1.0",
  "kind": "exporter",
  "description": "What it does.",
  "entry": "./index.ts",
  "cli": {
    "entry": "./cli.ts",
    "commands": [
      {
        "name": "export:my-exporter",
        "summary": "Shown in the CLI help",
        "allowAll": false,
        "options": [
          { "flags": "--no-build", "description": "Reuse the existing dist/" }
        ]
      }
    ]
  },
  "compat": { "makelier": ">=1.3.5" },
  "requires": []
}
```

- `kind` must be `"exporter"` (the only kind).
- Command names must be `export:<name>` and unique; Core commands cannot be overridden.
- `compat.makelier` is **required** and checked against the `version` in the root `package.json`. Syntax: `>=1.3.5`, `^1.3.5`, `~1.3.5`, `>=1.3.0 <2.0.0`, `a || b`. Leading zeros are tolerated (`1.3.05` = `1.3.5`).
- `options`: declare each flag as `--name` (boolean) or `--name=<value>` (lowercase letters, digits and `-`).
  Any other form in the manifest (e.g. `--name <value>`, `-n`) makes the **whole plugin be skipped** with a warning.
  At run time, flags that are not declared are rejected with "Unknown option".
- `requires` lists ids of other plugins that must be present and valid; otherwise this plugin is skipped.
- `allowAll: true` accepts `npm run mkl -- export:x all`.

A plugin that is invalid, incompatible, or missing a required plugin is **skipped with a warning**; other plugins keep working.

## `cli.ts`

```ts
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

export async function run(ctx: PluginRunContext): Promise<void> {
    for (const item of ctx.sites) {
        if (!ctx.flags.has('no-build')) await ctx.runBuild([item]);
        // ... export item
    }
}
```

`ctx` has `command`, `sites` (already resolved by Core), `flags`, `values`, `projectRoot` and `runBuild`. The module is imported only when one of the plugin's commands runs.

## Tests

A plugin keeps its tests next to its code, in `plugins/<id>/__tests__/*.test.ts`. They are picked up by `vitest.config.ts` automatically.

```bash
npm run test:core                                   # everything (Core + all plugins)
npm run test:plugin                                 # all plugins only
npx vitest run --config vitest.config.ts plugins/wp-theme   # one plugin
```

Tests of code in `core/block-editor/` live in `tests/block-editor/`, because that code is shared and belongs to no single plugin. Removing a plugin folder removes its tests with it.

## Shared code

Code used by more than one exporter lives in `core/block-editor/` (Block discovery, attribute schema, page renderer, project loader, ...). Plugins may import from `core/`; Core must never import from `plugins/`.
