import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { loadPluginRegistry } from '../../core/plugin-loader/discover.ts';

let root: string;

function writePlugin(dir: string, manifest: unknown, withCli = true) {
    const pluginDir = path.join(root, 'plugins', dir);
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(
        path.join(pluginDir, 'makelier.plugin.json'),
        typeof manifest === 'string' ? manifest : JSON.stringify(manifest),
    );
    if (withCli) fs.writeFileSync(path.join(pluginDir, 'cli.ts'), 'export async function run() {}');
}

const base = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    kind: 'exporter',
    cli: { entry: './cli.ts', commands: [{ name: `export:${id}`, summary: id }] },
    compat: { makelier: '>=1.3.5' },
    ...extra,
});

const load = (coreVersion = '1.3.5') =>
    loadPluginRegistry(root, { coreVersion, reservedCommands: ['dev', 'build', 'preview'] });

beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'makelier-plugins-'));
});
afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
});

describe('loadPluginRegistry', () => {
    it('returns an empty registry without a plugins/ directory', () => {
        const reg = load();
        expect(reg.plugins).toEqual([]);
        expect(reg.commands.size).toBe(0);
    });

    it('registers commands of a valid plugin and ignores folders without manifest', () => {
        writePlugin('alpha', base('alpha', {
            cli: {
                entry: './cli.ts',
                commands: [{
                    name: 'export:alpha',
                    allowAll: true,
                    options: [{ flags: '--no-build' }, { flags: '--out=<dir>' }],
                }],
            },
        }));
        fs.mkdirSync(path.join(root, 'plugins', 'not-a-plugin'), { recursive: true });

        const reg = load();
        const cmd = reg.commands.get('export:alpha')!;

        expect(reg.skipped).toEqual([]);
        expect(cmd.pluginId).toBe('alpha');
        expect(cmd.allowAll).toBe(true);
        expect([...cmd.allowedFlags].sort()).toEqual(['no-build', 'out']);
    });

    it('skips plugins whose compat range does not match the core version', () => {
        writePlugin('future', base('future', { compat: { makelier: '>=9.0.0' } }));

        const reg = load('1.3.5');

        expect(reg.commands.size).toBe(0);
        expect(reg.skipped[0].message).toContain('>=9.0.0');
    });

    it('accepts a core version written with a leading zero', () => {
        writePlugin('alpha', base('alpha'));
        expect(load('1.3.05').commands.has('export:alpha')).toBe(true);
    });

    it('skips invalid JSON, missing compat and missing cli entry', () => {
        writePlugin('broken', '{ nope');
        writePlugin('nocompat', { ...base('nocompat'), compat: undefined });
        writePlugin('nocli', base('nocli'), false);

        const reg = load();

        expect(reg.commands.size).toBe(0);
        expect(reg.skipped.map((s) => s.plugin).sort()).toEqual(['broken', 'nocli', 'nocompat']);
    });

    it('rejects non-export commands and Core-reserved names', () => {
        writePlugin('bad', base('bad', {
            cli: { entry: './cli.ts', commands: [{ name: 'build' }] },
        }));

        expect(load().skipped).toHaveLength(1);
    });

    it('rejects a cli.entry that escapes the plugin directory', () => {
        writePlugin('escape', base('escape', {
            cli: { entry: '../other/cli.ts', commands: [{ name: 'export:escape' }] },
        }));

        const reg = load();
        expect(reg.commands.size).toBe(0);
        expect(reg.skipped[0].message).toContain('inside the plugin directory');
    });

    it('rejects duplicate ids and duplicate command names', () => {
        writePlugin('one', base('same'));
        writePlugin('two', base('same'));
        writePlugin('three', base('three', {
            cli: { entry: './cli.ts', commands: [{ name: 'export:same' }] },
        }));

        const reg = load();

        expect([...reg.commands.keys()]).toEqual(['export:same']);
        expect(reg.skipped).toHaveLength(2);
    });

    it('drops plugins with missing `requires`, transitively', () => {
        writePlugin('a', base('a', { requires: ['b'] }));
        writePlugin('b', base('b', { requires: ['missing'] }));
        writePlugin('c', base('c'));

        const reg = load();

        expect([...reg.commands.keys()]).toEqual(['export:c']);
        expect(reg.skipped.map((s) => s.plugin).sort()).toEqual(['a', 'b']);
    });

    it('keeps plugins whose `requires` are satisfied', () => {
        writePlugin('a', base('a', { requires: ['b'] }));
        writePlugin('b', base('b'));

        expect([...load().commands.keys()].sort()).toEqual(['export:a', 'export:b']);
    });
});
