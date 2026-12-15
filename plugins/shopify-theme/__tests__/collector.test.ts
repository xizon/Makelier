import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { SiteContext } from '../../../core/utils/types.ts';

/**
 * The collector renders pages with Vite (SSR). That step is replaced here by
 * ready-made HTML; routing, URL rewriting, compiling and writing the theme
 * are the real code.
 */
const state = vi.hoisted(() => ({
    pages: [] as Array<{ slug: string; body: string; css?: string[]; js?: string[] }>,
}));

vi.mock('../../../core/discovery/pages.ts', () => ({
    discoverPages: () => state.pages.map((item) => ({
        slug: item.slug,
        htmlFileName: `${item.slug}.html`,
        bodyClass: 'page',
        seo: { title: item.slug },
    })),
}));

// The documentation copies Bootstrap from the project; it has its own test (tests/doc/shopify).
const docs = vi.hoisted(() => ({ generate: vi.fn() }));

vi.mock('../../../core/doc/shopify/generator.ts', () => ({
    generateShopifyDocumentation: async (options: { themeDir: string }) => {
        docs.generate(options);

        return `${options.themeDir}-doc`;
    },
}));

vi.mock('../../../core/block-editor/block-discovery.ts', () => ({
    discoverBlockDefinitions: () => [],
}));

vi.mock('../../../core/block-editor/project/page-renderer.ts', () => ({
    renderEditorPages: async (options: { pages: Array<{ slug: string }>; onPageRendered: (item: unknown) => void }) => {
        for (const page of options.pages) {
            const item = state.pages.find((entry) => entry.slug === page.slug)!;

            options.onPageRendered({
                page,
                body: item.body,
                cssHrefs: item.css ?? [],
                jsHrefs: item.js ?? [],
                blockInstances: [],
            });
        }

        return [];
    },
}));

import { collectShopifyProject } from '../project-collector.ts';
import { exportShopifyTheme } from '../theme-exporter.ts';

let root: string;
let site: SiteContext;

beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-shopify-collect-'));

    fs.mkdirSync(path.join(root, 'dist/assets/images'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist/assets/site.css'), '.a{background:url(./images/bg.png)}');
    fs.mkdirSync(path.join(root, 'dist/assets/chunks'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist/assets/site.js'), 'import("./chunks/x.js")');
    fs.writeFileSync(path.join(root, 'dist/assets/chunks/x.js'), 'export default 1');
    fs.writeFileSync(path.join(root, 'dist/assets/images/bg.png'), 'png');
    fs.writeFileSync(path.join(root, 'dist/assets/images/hero.png'), 'png');

    site = {
        root,
        name: 'shop',
        title: 'Shop',
        config: { title: 'My Shop', version: '2.1.0' },
        paths: { dist: path.join(root, 'dist'), pages: path.join(root, 'src/pages'), components: path.join(root, 'src/components') },
    } as unknown as SiteContext;

    state.pages = [];
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

const css = ['./assets/site.css'];
const js = ['./assets/site.js'];

describe('collectShopifyProject', () => {
    it('routes, localizes and compiles every page', async () => {
        state.pages = [
            { slug: 'parts-header', body: '<header><a href="index.html"><img src="./assets/images/hero.png"></a><nav data-slot="nav"><ul><li><a>x</a></li></ul></nav></header>', css, js },
            { slug: 'index', body: '<h1>Hi {{ x }}</h1><a href="about.html">About</a>', css, js },
            { slug: 'about', body: '<h1 data-slot="title"></h1>', css, js },
            { slug: 'blog', body: '<section data-slot="posts"><article data-slot="post"><h2 data-slot="title"></h2></article></section>', css, js },
        ];

        const { pages, assets } = await collectShopifyProject({ projectRoot: root, site });
        const by = (slug: string) => pages.find((item) => item.page.slug === slug)!;

        expect(by('parts-header').plan.route.template).toBe('sections/header.liquid');
        // pages/index is a page like the others, never the home page of the store.
        expect(by('index').plan.route).toMatchObject({ template: 'templates/page.index.json', front: false });
        expect(by('about').plan.route.template).toBe('templates/page.about.json');
        expect(by('blog').plan.route.template).toBe('templates/blog.json');

        // Tokens are gone, Liquid is in.
        expect(by('parts-header').markup).toContain(`{{ 'hero.png' | asset_url }}`);
        expect(by('parts-header').markup).toContain('href="{{ routes.root_url }}"');
        expect(by('index').markup).toContain(`{{ '{{' }} x }}`);
        expect(by('index').markup).toContain(`/pages/about"`);
        expect(by('about').markup).toContain('{{ page.title | escape }}');
        expect(by('blog').markup).toContain('paginate blog.articles by 10');
        expect(pages.every((item) => !item.markup.includes('MKL_'))).toBe(true);

        expect(assets.files.get('assets/images/hero.png')).toBe('hero.png');
    });

    it('uses the map file of the Site to route a folder', async () => {
        fs.writeFileSync(path.join(root, 'shopify-theme-map.config.json'), JSON.stringify({
            'shop-{slug}': { template: 'templates/page.{slug}.json' },
        }));

        state.pages = [{ slug: 'shop-sale', body: '<h1>Sale</h1>' }];

        const { pages } = await collectShopifyProject({ projectRoot: root, site });

        expect(pages[0].plan.route.template).toBe('templates/page.sale.json');
        expect(pages[0].plan.matched).toBe(true);
    });

    it('stops when two folders become the same template', async () => {
        state.pages = [
            { slug: 'page-about', body: '<h1>a</h1>' },
            { slug: 'about', body: '<h1>b</h1>' },
        ];

        await expect(collectShopifyProject({ projectRoot: root, site }))
            .rejects.toThrow(/both become templates\/page\.about\.json/);
    });

    it('refuses routes to parts/ and layout/', async () => {
        fs.writeFileSync(path.join(root, 'shopify-theme-map.config.json'), JSON.stringify({
            theme: { template: 'layout/theme.liquid' },
        }));

        state.pages = [{ slug: 'theme', body: '<p>x</p>' }];

        await expect(collectShopifyProject({ projectRoot: root, site }))
            .rejects.toThrow(/layout is generated/);
    });

    it('fails with a clear message when the Site has no pages', async () => {
        await expect(collectShopifyProject({ projectRoot: root, site })).rejects.toThrow(/No pages found/);
    });
});

describe('exportShopifyTheme', () => {
    it('writes the theme to dist-shopify-theme/<slug> from the Site title', async () => {
        state.pages = [
            { slug: 'parts-header', body: '<header><a data-slot="logo"></a></header>', css, js },
            { slug: 'parts-footer', body: '<footer>f</footer>', css, js },
            { slug: 'product', body: '<h1 data-slot="title"></h1>', css, js },
        ];

        const { info, themeDir, docDir } = await exportShopifyTheme(site, root);
        const read = (file: string) => fs.readFileSync(path.join(themeDir, file), 'utf8');

        expect(docDir).toBe(`${themeDir}-doc`);
        expect(docs.generate).toHaveBeenCalledWith(expect.objectContaining({
            themeDir,
            info: expect.objectContaining({ title: 'My Shop', version: '2.1.0' }),
            pages: [expect.objectContaining({ slug: 'product', template: 'templates/product.json' })],
        }));
        expect(JSON.parse(read('templates/index.json')).sections.main.type).toBe('main-index');

        expect(info).toMatchObject({ title: 'My Shop', slug: 'shop', version: '2.1.0' });
        expect(themeDir).toBe(path.join(root, 'dist-shopify-theme', 'shop'));

        expect(JSON.parse(read('templates/product.json')).sections.main.type).toBe('main-product');
        expect(JSON.parse(read('config/settings_schema.json'))[0]).toMatchObject({ theme_name: 'My Shop', theme_version: '2.1.0' });
        expect(JSON.parse(read('locales/en.default.json'))).toEqual({});
        expect(read('assets/site.css')).toContain('url(bg.png)');
        expect(read('assets/site.js')).toBe('import("./x.js")');
        expect(read('layout/theme.liquid')).toContain("{% sections 'header-group' %}");
    });

    it('replaces the previous export instead of leaving stale files', async () => {
        state.pages = [{ slug: 'product', body: '<h1 data-slot="title"></h1>' }];

        const { themeDir } = await exportShopifyTheme(site, root);

        fs.writeFileSync(path.join(themeDir, 'stale.txt'), 'old');

        await exportShopifyTheme(site, root);

        expect(fs.existsSync(path.join(themeDir, 'stale.txt'))).toBe(false);
    });
});
