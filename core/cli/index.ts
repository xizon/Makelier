#!/usr/bin/env node
import { runDev } from "./commands/dev.ts";
import { runBuild } from "./commands/build.ts";
import { runPreview } from "./commands/preview.ts";
import { runExportReact } from "./commands/export-react.ts";
import { runExportWP } from './commands/export-wp.ts';
import { runExportHtmlEd } from './commands/export-html-ed.ts';
import { runExportWpTheme } from './commands/export-wp-theme.ts';
import { parseArgs } from './parse-args.ts';
import { discoverSites } from "./discover-sites.ts";
import { resolveSites } from "./resolve-site.ts";

import type {
    CliCommand
} from '../utils/types.ts';

function printHelp() {
    console.log(`
CLI

Usage:
    npm run dev -- [site-name]
    npm run build -- [site-name|all]
    npm run preview -- [site-name]
    npm run export:react -- [site-name|all]
    npm run export:wp -- [site-name]
    npm run export:html-ed -- [site-name] [--no-build]
    npm run export:wp-theme -- [site-name] [--no-build]


Rules:
    - A single discovered Site is selected automatically.
    - Multiple Sites require an explicit Site name.
    - "all" is supported only by build and export:react.
    - export:wp-theme exports a block theme (Twenty Twenty-Five layout) whose
      pages are edited in the Customizer. Like export:html-ed it builds first.
    - export:html-ed runs "build" first, so the Editor always matches the
      current source. Use --no-build to reuse the existing dist/.
`);
}

async function main() {
    const [, , rawCommand, ...args] = process.argv;
    if (!rawCommand || rawCommand === "help" || rawCommand === "--help" || rawCommand === "-h") {
        printHelp();
        return;
    }

    const command = rawCommand as CliCommand;
    const supported: CliCommand[] = [
        "dev",
        "build",
        "preview",
        "export:react",
        "export:wp",
        'export:html-ed',
        'export:wp-theme',
    ];

    if (!supported.includes(command)) {
        console.error(`[Makelier] Unknown command: ${rawCommand}`);
        printHelp();
        process.exitCode = 1;
        return;
    }

    const { positional, flags } = parseArgs(args);

    if (positional.length > 1) {
        throw new Error(`[Makelier] Expected at most one Site argument, received: ${positional.join(" ")}`);
    }

    const knownFlags = (command === 'export:html-ed' || command === 'export:wp-theme') ? ['no-build'] : [];
    const unknownFlags = [...flags].filter((flag) => !knownFlags.includes(flag));

    if (unknownFlags.length > 0) {
        throw new Error(`[Makelier] Unknown option for ${command}: ${unknownFlags.map((flag) => `--${flag}`).join(" ")}`);
    }

    const sites = await discoverSites();
    const selected = resolveSites(command, positional[0], sites);

    switch (command) {
        case "dev":
            await runDev(selected[0]);
            break;
        case "build":
            await runBuild(selected);
            break;
        case "preview":
            await runPreview(selected[0]);
            break;
        case "export:react":
            await runExportReact(selected);
            break;
        case 'export:wp':
            await runExportWP(selected);
            break;
        case 'export:html-ed':
            await runExportHtmlEd(selected, {
                build: !flags.has('no-build'),
            });
            break;
        case 'export:wp-theme':
            await runExportWpTheme(selected, {
                build: !flags.has('no-build'),
            });
            break;

            
    }
}

main().catch((error: unknown) => {
    console.error("[Makelier] CLI failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
