import fs from 'node:fs';
import path from 'node:path';

import type {
    LoadedPlugin,
    PluginDiagnostic,
    PluginManifest,
    PluginRegistry,
    RegisteredCommand,
} from './types.ts';
import { flagName, validateManifest } from './manifest.ts';
import { satisfiesRange } from './version.ts';

export const PLUGIN_MANIFEST_FILE = 'makelier.plugin.json';

export interface LoadPluginsOptions {
    /** Version of the running Makelier (package.json "version"). */
    coreVersion: string;
    /** Command names owned by Core; plugins may not register them. */
    reservedCommands?: Iterable<string>;
    /** Plugins directory; defaults to `<projectRoot>/plugins`. */
    pluginsDir?: string;
}

/**
 * Scan `plugins/`, validate every manifest and build the command table.
 *
 * Only JSON is read here. Plugin code is imported lazily, when one of its
 * commands is actually run (see `runPluginCommand`).
 */
export function loadPluginRegistry(
    projectRoot: string,
    options: LoadPluginsOptions,
): PluginRegistry {
    const pluginsRoot = options.pluginsDir ?? path.join(projectRoot, 'plugins');
    const reserved = new Set(options.reservedCommands ?? []);

    const skipped: PluginDiagnostic[] = [];
    const candidates: LoadedPlugin[] = [];

    if (!fs.existsSync(pluginsRoot)) {
        return { plugins: [], commands: new Map(), skipped };
    }

    const dirs = fs.readdirSync(pluginsRoot, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
        .map((e) => e.name)
        .sort();

    // ---- 1. read + validate manifests ------------------------------------
    const seenIds = new Map<string, string>();

    for (const dirName of dirs) {
        const dir = path.join(pluginsRoot, dirName);
        const manifestPath = path.join(dir, PLUGIN_MANIFEST_FILE);
        if (!fs.existsSync(manifestPath)) continue; // not a plugin

        const skip = (message: string) => skipped.push({ plugin: dirName, message });

        let raw: unknown;
        try {
            raw = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        } catch (error) {
            skip(`cannot parse ${PLUGIN_MANIFEST_FILE}: ${(error as Error).message}`);
            continue;
        }

        const errors = validateManifest(raw, dir);
        if (errors.length > 0) {
            skip(errors.join('; '));
            continue;
        }

        const manifest = raw as PluginManifest;

        if (seenIds.has(manifest.id)) {
            skip(`duplicate plugin id "${manifest.id}" (also used by plugins/${seenIds.get(manifest.id)})`);
            continue;
        }

        if (!satisfiesRange(options.coreVersion, manifest.compat.makelier)) {
            skip(
                `requires Makelier ${manifest.compat.makelier}, ` +
                `but this is ${options.coreVersion}`,
            );
            continue;
        }

        const cliEntry = path.resolve(dir, manifest.cli.entry);
        if (!fs.existsSync(cliEntry)) {
            skip(`cli.entry not found: ${manifest.cli.entry}`);
            continue;
        }

        seenIds.set(manifest.id, dirName);
        candidates.push({ dir, manifestPath, manifest });
    }

    // ---- 2. drop plugins whose `requires` are missing (until stable) ------
    let active = candidates;
    for (;;) {
        const ids = new Set(active.map((p) => p.manifest.id));
        const next = active.filter((p) => {
            const missing = (p.manifest.requires ?? []).filter((id) => !ids.has(id));
            if (missing.length === 0) return true;
            skipped.push({
                plugin: path.basename(p.dir),
                message: `requires plugin(s) that are missing or invalid: ${missing.join(', ')}`,
            });
            return false;
        });
        if (next.length === active.length) break;
        active = next;
    }

    // ---- 3. build the command table ---------------------------------------
    const commands = new Map<string, RegisteredCommand>();
    const plugins: LoadedPlugin[] = [];

    for (const plugin of active) {
        const dirName = path.basename(plugin.dir);
        const cliEntry = path.resolve(plugin.dir, plugin.manifest.cli.entry);
        const registered: RegisteredCommand[] = [];
        let conflict: string | null = null;

        for (const spec of plugin.manifest.cli.commands) {
            if (reserved.has(spec.name)) {
                conflict = `command "${spec.name}" is reserved by Core`;
                break;
            }
            if (commands.has(spec.name) || registered.some((c) => c.name === spec.name)) {
                const owner = commands.get(spec.name)?.pluginId ?? plugin.manifest.id;
                conflict = `command "${spec.name}" is already registered by "${owner}"`;
                break;
            }
            registered.push({
                ...spec,
                pluginId: plugin.manifest.id,
                cliEntry,
                allowedFlags: new Set(
                    (spec.options ?? [])
                        .map((o) => flagName(o.flags))
                        .filter((n): n is string => n !== null),
                ),
            });
        }

        if (conflict) {
            skipped.push({ plugin: dirName, message: conflict });
            continue;
        }

        for (const c of registered) commands.set(c.name, c);
        plugins.push(plugin);
    }

    return { plugins, commands, skipped };
}
