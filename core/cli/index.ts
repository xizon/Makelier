#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import { runDev } from "./commands/dev.ts";
import { runBuild } from "./commands/build.ts";
import { runPreview } from "./commands/preview.ts";
import { parseArgs } from './parse-args.ts';
import { discoverSites } from "./discover-sites.ts";
import { resolveSites } from "./resolve-site.ts";

import {
    loadPluginRegistry,
    runPluginCommand,
} from "../plugin-loader/index.ts";

import type { PluginRegistry } from "../plugin-loader/index.ts";

/** Commands implemented by Core. Everything `export:*` comes from plugins/. */
const CORE_COMMANDS = ["dev", "build", "preview"] as const;
type CoreCommand = typeof CORE_COMMANDS[number];

/** Core commands that accept the "all" Site argument. */
const CORE_ALL_SUPPORTED: readonly string[] = ["build"];

function readCoreVersion(projectRoot: string): string {
    const pkg = JSON.parse(
        fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8"),
    ) as { version?: string };

    return pkg.version ?? "0.0.0";
}

function printHelp(registry: PluginRegistry) {
    const lines: string[] = [
        "",
        "CLI",
        "",
        "Usage:",
        "    npm run dev -- [site-name]",
        "    npm run build -- [site-name|all]",
        "    npm run preview -- [site-name]",
        "    npm run mkl -- help",
    ];

    const exporters = [...registry.commands.values()];

    for (const command of exporters) {
        const flags = (command.options ?? []).map((o) => ` [${o.flags}]`).join("");
        const target = command.allowAll ? "[site-name|all]" : "[site-name]";
        lines.push(`    npm run mkl -- ${command.name} ${target}${flags}`);
    }

    lines.push("", "Rules:");
    lines.push("    - A single discovered Site is selected automatically.");
    lines.push("    - Multiple Sites require an explicit Site name.");
    lines.push('    - "all" is supported only by build and exporters that declare it.');

    if (exporters.length > 0) {
        lines.push("", "Exporters (plugins/):");
        for (const command of exporters) {
            lines.push(`    ${command.name.padEnd(18)} ${command.summary ?? ""}  [${command.pluginId}]`);
            for (const option of command.options ?? []) {
                lines.push(`        ${option.flags.padEnd(16)} ${option.description ?? ""}`);
            }
        }
    } else {
        lines.push("", "No exporter plugins found in plugins/.");
    }

    console.log(lines.join("\n") + "\n");
}

function printSkippedPlugins(registry: PluginRegistry) {
    for (const { plugin, message } of registry.skipped) {
        console.warn(`[Makelier] Plugin "plugins/${plugin}" was skipped: ${message}`);
    }
}

async function main() {
    const projectRoot = process.cwd();
    const [, , rawCommand, ...args] = process.argv;

    const registry = loadPluginRegistry(projectRoot, {
        coreVersion: readCoreVersion(projectRoot),
        reservedCommands: CORE_COMMANDS,
    });

    if (!rawCommand || rawCommand === "help" || rawCommand === "--help" || rawCommand === "-h") {
        printSkippedPlugins(registry);
        printHelp(registry);
        return;
    }

    const isCore = (CORE_COMMANDS as readonly string[]).includes(rawCommand);
    const pluginCommand = registry.commands.get(rawCommand);

    if (!isCore && !pluginCommand) {
        printSkippedPlugins(registry);
        console.error(`[Makelier] Unknown command: ${rawCommand}`);
        printHelp(registry);
        process.exitCode = 1;
        return;
    }

    // Skipped plugins are only reported when they could matter.
    if (registry.skipped.length > 0 && rawCommand.startsWith("export:")) {
        printSkippedPlugins(registry);
    }

    const { positional, flags, values } = parseArgs(args);

    if (positional.length > 1) {
        throw new Error(`[Makelier] Expected at most one Site argument, received: ${positional.join(" ")}`);
    }

    const knownFlags = pluginCommand ? pluginCommand.allowedFlags : new Set<string>();
    const unknownFlags = [...flags].filter((flag) => !knownFlags.has(flag));

    if (unknownFlags.length > 0) {
        throw new Error(`[Makelier] Unknown option for ${rawCommand}: ${unknownFlags.map((flag) => `--${flag}`).join(" ")}`);
    }

    const sites = await discoverSites();
    const allowAll = pluginCommand
        ? pluginCommand.allowAll === true
        : CORE_ALL_SUPPORTED.includes(rawCommand);
    const selected = resolveSites(rawCommand as never, positional[0], sites, allowAll);

    if (pluginCommand) {
        await runPluginCommand(pluginCommand, {
            command: rawCommand,
            sites: selected,
            flags,
            values,
            projectRoot,
            runBuild,
        });
        return;
    }

    switch (rawCommand as CoreCommand) {
        case "dev":
            await runDev(selected[0]);
            break;
        case "build":
            await runBuild(selected);
            break;
        case "preview":
            await runPreview(selected[0]);
            break;
    }
}

main().catch((error: unknown) => {
    console.error("[Makelier] CLI failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
