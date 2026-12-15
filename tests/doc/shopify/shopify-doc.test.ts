import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { generateShopifyDocumentation } from '../../../core/doc/shopify/generator.ts';
import { generateShopifyDocPages, previewUrl, type ShopifyDocPage } from '../../../core/doc/shopify/pages.ts';

import type { SiteContext } from '../../../core/utils/types.ts';

const pages: ShopifyDocPage[] = [
    {
        slug: 'home',
        template: 'templates/page.home.json',
        routeName: 'page.home',
        title: 'Welcome',
        settings: [
            { type: 'text', id: 'heading', label: 'Heading', default: 'Hello' },
            { type: 'header' },
        ],
    },
    { slug: 'product', template: 'templates/product.json', routeName: 'product', title: 'Product', settings: [] },
];

describe('previewUrl', () => {
    it('opens a page template with ?view=<suffix>', () => {
        expect(previewUrl({ routeName: 'page.home' })).toBe('http://127.0.0.1:9292/pages/home?view=home');
        expect(previewUrl({ routeName: 'product.gift' })).toBe('http://127.0.0.1:9292/products/<product-handle>?view=gift');
    });

    it('has no address for a template without suffix', () => {
        expect(previewUrl({ routeName: 'product' })).toBeNull();
    });
});

describe('generateShopifyDocPages', () => {
    it('describes the template and each setting with an id', () => {
        const [home, product] = generateShopifyDocPages(pages);

        expect(home.id).toBe('home');
        expect(home.components.map((item) => item.title)).toEqual(['Template', 'Heading']);
        expect(home.components[0].description).toContain('/pages/home?view=home');
        expect(home.components[1].description).toContain('Default: Hello');
        expect(product.components).toHaveLength(1);
    });
});

describe('generateShopifyDocumentation', () => {
    let out: string;

    beforeEach(() => {
        out = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-shopify-doc-'));
    });

    afterEach(() => fs.rmSync(out, { recursive: true, force: true }));

    it('writes index.html next to the theme folder, not inside it', async () => {
        const themeDir = path.join(out, 'dist-shopify-theme', 'acme');
        const site = { config: { title: 'Acme', description: 'A store', author: { name: 'Jane' } } } as unknown as SiteContext;

        const docDir = await generateShopifyDocumentation({
            projectRoot: process.cwd(),
            site,
            info: { title: 'Acme Store', version: '1.2.3' },
            themeDir,
            pages,
        });

        expect(docDir).toBe(`${themeDir}/__doc__`);
        expect(fs.existsSync(path.join(themeDir, 'doc'))).toBe(false);

        const html = fs.readFileSync(path.join(docDir, 'index.html'), 'utf8');

        expect(html).toContain('Acme Store - Documentation');
        expect(html).toContain('Version 1.2.3');
        expect(html).toContain('shopify theme dev');
        expect(html).toContain('/pages/home?view=home');
        expect(html).toContain('id="page-home"');
        expect(html).toContain('Jane');
        expect(fs.existsSync(path.join(docDir, 'assets/css/bootstrap.min.css'))).toBe(true);
    });
});
