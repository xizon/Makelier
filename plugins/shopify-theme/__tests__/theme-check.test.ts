import { afterAll, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { compileSemanticHtml, shopifyTarget } from '../../../core/engines/semantic-html/index.ts';

import { planAssets } from '../assets.ts';
import { createDefaultPages } from '../project-collector.ts';
import { planShopifyPage } from '../page-plan.ts';
import { resolveSettingTokens } from '../settings.ts';
import { reportThemeCheck, runThemeCheck } from '../theme-check.ts';
import { writeTheme } from '../theme-exporter.ts';

import type { SiteContext } from '../../../core/utils/types.ts';

import { COMMERCE_PAGES } from './fixtures/commerce-pages.ts';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-check-'));

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

function exportCommerceTheme(extra: Array<[string, string]> = [], defaults = false): string {
    const dist = path.join(root, 'dist');

    fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'assets/site.css'), 'body{margin:0}');
    fs.writeFileSync(path.join(dist, 'assets/site.js'), 'console.log(1)');

    const pages = [...COMMERCE_PAGES, ...extra].map(([name, html]) => {
        const plan = planShopifyPage(name, shopifyTarget.routes);
        const result = compileSemanticHtml(html, { target: shopifyTarget, route: plan.route, source: name });

        return {
            page: { slug: name, bodyClass: 'page', seo: {} } as never,
            plan,
            markup: resolveSettingTokens(result.markup),
            cssHrefs: ['./assets/site.css'],
            jsHrefs: ['./assets/site.js'],
            reports: result.reports,
            settings: [],
            notes: [],
        };
    });

    const themeDir = path.join(root, 'theme');

    writeTheme({
        site: { root, name: 'store', title: 'Store', config: {}, paths: { dist } } as unknown as SiteContext,
        themeDir,
        project: { pages: defaults ? [...pages, ...createDefaultPages(pages, shopifyTarget.routes, true)] : pages, assets: planAssets(dist), defaults },
        info: { slug: 'store', title: 'Store', version: '1.0.0', author: 'Makelier', documentationUrl: 'https://example.com', supportUrl: 'https://example.com' },
    });

    return themeDir;
}

/** Only one page of the Site: the rest of the theme comes from the defaults. */
function exportDefaultsOnly(page: [string, string]): string {
    const dist = path.join(root, 'dist-defaults');

    fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'assets/site.css'), 'body{margin:0}');

    const plan = planShopifyPage(page[0], shopifyTarget.routes);
    const result = compileSemanticHtml(page[1], { target: shopifyTarget, route: plan.route, source: page[0] });
    const real = [{
        page: { slug: page[0], bodyClass: 'page', seo: {} } as never,
        plan,
        markup: result.markup,
        cssHrefs: ['./assets/site.css'],
        jsHrefs: [],
        reports: result.reports,
        settings: [],
        notes: [],
    }];

    const themeDir = path.join(root, 'theme-defaults');

    writeTheme({
        site: { root, name: 'store', title: 'Store', config: {}, paths: { dist } } as unknown as SiteContext,
        themeDir,
        project: { pages: [...real, ...createDefaultPages(real, shopifyTarget.routes, true)], assets: planAssets(dist), defaults: true },
        info: { slug: 'store', title: 'Store', version: '1.0.0', author: 'Makelier', documentationUrl: 'https://example.com', supportUrl: 'https://example.com' },
    });

    return themeDir;
}

/**
 * The whole export, checked by Shopify's own `theme check`: Liquid syntax, JSON,
 * required files. Runs when `@shopify/theme-check-node` is installed.
 */
const installed = await runThemeCheck(root).then((result) => result.available).catch(() => false);

describe.skipIf(!installed)('Shopify theme check on the exported store theme', () => {
    it('finds no offenses', async () => {
        const result = await runThemeCheck(exportCommerceTheme());

        expect(result.offenses).toEqual([]);
    });

    it('finds no offenses in the default templates alone (a Site with one page)', async () => {
        const dist = path.join(root, 'dist');

        fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });

        const home = ['pricing', '<h1>Pricing</h1>'] as [string, string];
        const result = await runThemeCheck(exportDefaultsOnly(home));

        expect(result.offenses).toEqual([]);
    });

    it('does catch a broken template (the check is real)', async () => {
        const themeDir = exportCommerceTheme();

        fs.appendFileSync(path.join(themeDir, 'sections/main-product.liquid'), '\n{% if %}<p>{{ x </p>\n');

        const result = await runThemeCheck(themeDir);

        expect(result.offenses.some((offense) => offense.severity === 'error')).toBe(true);
        expect(reportThemeCheck(result)).toBe(false);
    });
});

describe('reportThemeCheck', () => {
    it('passes when the checker is not installed, with a hint', () => {
        expect(reportThemeCheck({ available: false, offenses: [] })).toBe(true);
    });

    it('fails on errors only', () => {
        const offense = { check: 'X', message: 'm', file: 'a', line: 1 };

        expect(reportThemeCheck({ available: true, offenses: [{ ...offense, severity: 'warning' }] })).toBe(true);
        expect(reportThemeCheck({ available: true, offenses: [{ ...offense, severity: 'error' }] })).toBe(false);
    });
});
