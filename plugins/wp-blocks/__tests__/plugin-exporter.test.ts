
/*
npx vitest run plugins/wp-blocks/__tests__/plugin-exporter.test.ts
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { exportWordPressPlugin } from '../plugin-exporter.ts';

import type { SiteContext } from '../../../core/utils/types.ts';

import { DEFAULT_PREFIX } from '../../../core/utils/const.ts';


const tempDirs: string[] = [];

const prefix = DEFAULT_PREFIX.toLowerCase();
const prefixLabel = DEFAULT_PREFIX.toUpperCase();


function createSite(
    name: string,
    config: Record<string, unknown> = {},
): SiteContext {
    const root = path.join(
        fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-wp-')),
        name,
    );

    tempDirs.push(path.dirname(root));

    const blockDir = path.join(root, '.makelier', 'wp', 'hero');

    fs.mkdirSync(blockDir, { recursive: true });
    fs.writeFileSync(path.join(blockDir, 'block.json'), '{}');
    fs.writeFileSync(path.join(blockDir, 'edit.js'), '');

    return {
        name,
        title: 'Title',
        root,
        config: {
            name,
            version: '1.0.0',
            lang: 'en',
            title: 'Title',
            ...config,
        },
        paths: {} as SiteContext['paths'],
    } as SiteContext;
}


afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});


describe('exportWordPressPlugin', () => {
    it('names the plugin after the site', () => {
        const site = createSite('product-elegant');

        const info = exportWordPressPlugin(site);

        const slug = `${prefix}-product-elegant-blocks`;
        const phpPrefix = `${prefix}_product_elegant_blocks`;
        const title = `${prefixLabel} Product Elegant Blocks`;

        const pluginDir = path.join(site.root, 'dist-wp-blocks', slug);
        const phpFile = path.join(pluginDir, `${slug}.php`);

        expect(info.slug).toBe(slug);
        expect(info.title).toBe(title);
        expect(info.blockNamespace).toBe('product-elegant');

        expect(fs.existsSync(pluginDir)).toBe(true);
        expect(fs.existsSync(phpFile)).toBe(true);

        const php = fs.readFileSync(phpFile, 'utf8');

        expect(php).toContain(`Plugin Name: ${title}`);
        expect(php).toContain(`Text Domain: ${slug}`);
        expect(php).toContain(`function ${phpPrefix}_register()`);
        expect(php).toContain(
            `add_filter('block_categories_all', '${phpPrefix}_block_category')`,
        );
        expect(php).toContain(`'${slug}-tailwind'`);

        // Nothing hard-coded to the old name.
        expect(php).not.toContain('makelier_blocks');
        expect(php).not.toContain('makelier-tailwind');
        expect(php).not.toContain('Plugin Name: Makelier');

        const readme = fs.readFileSync(
            path.join(pluginDir, 'readme.txt'),
            'utf8',
        );

        expect(readme.startsWith(`=== ${title} ===`)).toBe(true);
    });

    it('writes the sidebar stylesheet and enqueues it in the editor only', () => {
        const site = createSite('shop');

        const info = exportWordPressPlugin(site);

        const slug = `${prefix}-shop-blocks`;
        const phpPrefix = `${prefix}_shop_blocks`;

        const pluginDir = path.join(site.root, 'dist-wp-blocks', slug);

        expect(
            fs.readFileSync(
                path.join(pluginDir, 'assets', 'editor.css'),
                'utf8',
            ),
        ).toContain(`.${DEFAULT_PREFIX}-wp-array-item`);

        const php = fs.readFileSync(
            path.join(pluginDir, `${slug}.php`),
            'utf8',
        );

        expect(info.slug).toBe(slug);

        expect(php).toContain(
            `add_action('enqueue_block_editor_assets', '${phpPrefix}_enqueue_editor_styles')`,
        );
    });

    it('escapes quotes in the plugin title inside PHP strings', () => {
        const site = createSite('shop', {
            wordpress: {
                pluginName: "Joe's \\ Blocks",
            },
        });

        const info = exportWordPressPlugin(site);

        const pluginDir = path.join(
            site.root,
            'dist-wp-blocks',
            info.slug,
        );

        const php = fs.readFileSync(
            path.join(pluginDir, `${info.slug}.php`),
            'utf8',
        );

        expect(php).toContain("'title' => 'Joe\\'s \\\\ Blocks'");
    });

    it('exports two sites without name clashes', () => {
        const a = exportWordPressPlugin(createSite('site-a'));
        const b = exportWordPressPlugin(createSite('site-b'));

        expect(a.slug).toBe(`${prefix}-site-a-blocks`);
        expect(b.slug).toBe(`${prefix}-site-b-blocks`);

        expect(a.slug).not.toBe(b.slug);
    });
});
