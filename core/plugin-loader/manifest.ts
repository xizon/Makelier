import path from 'node:path';

import type { PluginManifest } from './types.ts';
import { isValidRange } from './version.ts';

const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const COMMAND_RE = /^export:[a-z0-9][a-z0-9-]*$/;

/**
 * Extract the flag name from an option declaration.
 * "--no-build" => "no-build", "--out=<dir>" => "out".
 */
export function flagName(flags: string): string | null {
    const m = /^--([a-z0-9][a-z0-9-]*)(?:=.*)?$/.exec(flags.trim());
    return m ? m[1] : null;
}

/**
 * Validate a parsed manifest. Returns a list of problems (empty = valid).
 * `pluginDir` is used to make sure `cli.entry` stays inside the plugin.
 */
export function validateManifest(raw: unknown, pluginDir: string): string[] {
    const errors: string[] = [];
    if (!raw || typeof raw !== 'object') return ['manifest must be a JSON object'];

    const m = raw as Partial<PluginManifest>;

    if (typeof m.id !== 'string' || !ID_RE.test(m.id)) {
        errors.push('"id" is required (lowercase letters, digits and "-")');
    }
    if (m.kind !== 'exporter') {
        errors.push(`unsupported "kind": ${JSON.stringify(m.kind)} (only "exporter" is supported)`);
    }

    // cli
    if (!m.cli || typeof m.cli !== 'object') {
        errors.push('"cli" is required');
    } else {
        if (typeof m.cli.entry !== 'string' || !m.cli.entry) {
            errors.push('"cli.entry" is required');
        } else {
            const abs = path.resolve(pluginDir, m.cli.entry);
            const rel = path.relative(pluginDir, abs);
            if (rel.startsWith('..') || path.isAbsolute(rel)) {
                errors.push('"cli.entry" must stay inside the plugin directory');
            }
        }

        if (!Array.isArray(m.cli.commands) || m.cli.commands.length === 0) {
            errors.push('"cli.commands" must be a non-empty array');
        } else {
            for (const cmd of m.cli.commands) {
                if (!cmd || typeof cmd.name !== 'string' || !COMMAND_RE.test(cmd.name)) {
                    errors.push(`command name must look like "export:<name>": ${JSON.stringify(cmd?.name)}`);
                    continue;
                }
                for (const option of cmd.options ?? []) {
                    if (typeof option?.flags !== 'string' || !flagName(option.flags)) {
                        errors.push(`${cmd.name}: invalid option flags ${JSON.stringify(option?.flags)} (use "--name" or "--name=<value>")`);
                    }
                }
            }
        }
    }

    // compat
    if (typeof m.compat?.makelier !== 'string') {
        errors.push('"compat.makelier" is required (e.g. ">=1.3.5")');
    } else if (!isValidRange(m.compat.makelier)) {
        errors.push(`"compat.makelier" is not a valid version range: ${JSON.stringify(m.compat.makelier)}`);
    }

    // requires
    if (m.requires !== undefined) {
        if (!Array.isArray(m.requires) || m.requires.some((id) => typeof id !== 'string')) {
            errors.push('"requires" must be an array of plugin ids');
        }
    }

    return errors;
}
