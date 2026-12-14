import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => ({
    order: [] as string[],
    check: { available: true, offenses: [] as Array<{ severity: string }> },
}));

vi.mock('../../../core/site/load-site.ts', () => ({
    loadSite: (root: string) => {
        calls.order.push(`load:${root}`);

        return { root };
    },
}));

vi.mock('../index.ts', () => ({
    exportShopifyTheme: async (site: { root: string }, projectRoot: string) => {
        calls.order.push(`export:${site.root}:${projectRoot}`);

        return { info: {}, themeDir: `${site.root}/dist-shopify-theme/x`, generated: [], alternates: [] };
    },
}));

vi.mock('../theme-check.ts', () => ({
    runThemeCheck: async (dir: string) => {
        calls.order.push(`check:${dir}`);

        return calls.check;
    },
    reportThemeCheck: (result: { offenses: Array<{ severity: string }> }) => !result.offenses.some((item) => item.severity === 'error'),
}));

import { run } from '../cli.ts';

import type { PluginRunContext } from '../../../core/plugin-loader/types.ts';

function context(flags: string[] = []): PluginRunContext {
    return {
        command: 'export:shopify-theme',
        sites: [{ name: 'a', root: '/sites/a' }, { name: 'b', root: '/sites/b' }] as never,
        flags: new Set(flags),
        values: new Map(),
        projectRoot: '/project',
        runBuild: async (sites) => {
            calls.order.push(`build:${sites.map((item) => item.name).join(',')}`);
        },
    };
}

beforeEach(() => {
    calls.order = [];
    calls.check = { available: true, offenses: [] };
    process.exitCode = undefined;
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

describe('export:shopify-theme', () => {
    it('builds each Site first, then exports it', async () => {
        await run(context());

        expect(calls.order).toEqual([
            'build:a', 'load:/sites/a', 'export:/sites/a:/project',
            'build:b', 'load:/sites/b', 'export:/sites/b:/project',
        ]);
    });

    it('--no-build reuses dist/', async () => {
        await run(context(['no-build']));

        expect(calls.order.some((item) => item.startsWith('build'))).toBe(false);
        expect(calls.order.filter((item) => item.startsWith('export'))).toHaveLength(2);
    });
});

describe('--check', () => {
    it('runs theme check on each exported theme', async () => {
        await run(context(['no-build', 'check']));

        expect(calls.order.filter((item) => item.startsWith('check'))).toEqual([
            'check:/sites/a/dist-shopify-theme/x',
            'check:/sites/b/dist-shopify-theme/x',
        ]);
        expect(process.exitCode).toBeUndefined();
    });

    it('fails the command when theme check finds an error', async () => {
        calls.check = { available: true, offenses: [{ severity: 'error' }] };

        await run(context(['no-build', 'check']));

        expect(process.exitCode).toBe(1);
    });

    it('does not run without the flag', async () => {
        await run(context(['no-build']));

        expect(calls.order.some((item) => item.startsWith('check'))).toBe(false);
    });
});
