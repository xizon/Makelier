import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
    compileSemanticHtml,
    loadRoutes,
    shopifyTarget,
} from '../../../core/engines/semantic-html/index.ts';

import { planAssets, rewriteCss, rewriteJs } from '../assets.ts';
import { planShopifyPage } from '../page-plan.ts';
import { createPageHref } from '../project-collector.ts';
import { fitSchemaName, groupSections, sectionNameOf, writeTheme } from '../theme-exporter.ts';
import { localizeHtml, localizeUrl, resolveTokens, type LocalizeContext } from '../url-localizer.ts';

import type { ShopifyPageSource, ShopifyProject } from '../project-collector.ts';
import type { SiteContext } from '../../../core/utils/types.ts';

let root: string;
let dist: string;
let context: LocalizeContext;

beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-shopify-'));
    dist = path.join(root, 'dist');

    const put = (file: string, content: string) => {
        fs.mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
        fs.writeFileSync(path.join(dist, file), content);
    };

    put('index.html', '<html></html>');
    put('assets/site-abc.css', '@font-face{src:url(../fonts/inter.woff2)} .h{background:url("./images/hero.jpg?v=1")} .x{background:url(data:image/png;base64,AAA)}');
    put('assets/main-def.js', 'import("./chunk-1.js");');
    put('assets/chunk-1.js', 'export default 1;');
    put('assets/images/hero.jpg', 'jpg');
    put('assets/images/logo.png', 'png');
    put('assets/models/logo.png', 'other logo');
    put('fonts/inter.woff2', 'font');
    put('assets/legacy.js', 'fetch("./images/hero.jpg")');

    context = {
        distDir: dist,
        assets: planAssets(dist),
        pageFiles: new Map([['about.html', 'about'], ['index.html', 'index']]),
    };
});

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('assets', () => {
    it('gives every file a unique flat name', () => {
        const { files } = context.assets;

        expect(files.get('assets/site-abc.css')).toBe('site-abc.css');
        expect(files.get('fonts/inter.woff2')).toBe('inter.woff2');
        expect(files.has('index.html')).toBe(false);

        const names = [...files.values()];

        expect(new Set(names).size).toBe(names.length);
        expect(names.every((name) => !name.includes('/'))).toBe(true);

        // Two logo.png: the second one gets its folder in the name.
        expect(files.get('assets/images/logo.png')).toBe('logo.png');
        expect(files.get('assets/models/logo.png')).toBe('assets--models--logo.png');
    });

    it('rewrites css urls to the flat names and keeps the rest', () => {
        const css = fs.readFileSync(path.join(dist, 'assets/site-abc.css'), 'utf8');
        const out = rewriteCss(css, 'assets/site-abc.css', context.assets, () => undefined);

        expect(out).toContain('url(inter.woff2)');
        expect(out).toContain('url("hero.jpg?v=1")');
        expect(out).toContain('url(data:image/png;base64,AAA)');
    });

    it('rewrites js that names a file by folder, and nothing else', () => {
        const plan = context.assets;

        // From the entry: a chunk in a sub folder, and a stylesheet next to it.
        expect(rewriteJs('import("./chunks/x.js");import("./chunk-1.js")', 'assets/main-def.js', { files: new Map([['assets/chunks/x.js', 'x.js'], ['assets/chunk-1.js', 'chunk-1.js']]) }))
            .toBe('import("./x.js");import("./chunk-1.js")');

        // Vite's preload list and new URL(..., import.meta.url).
        expect(rewriteJs('__vite__mapDeps(["./chunks/preload.js","./a-1.css"]);new URL(`../fonts/inter.woff2`,import.meta.url)', 'assets/home.js', {
            files: new Map([['assets/chunks/preload.js', 'preload.js'], ['assets/a-1.css', 'a-1.css'], ['fonts/inter.woff2', 'inter.woff2']]),
        })).toBe('__vite__mapDeps(["./preload.js","./a-1.css"]);new URL(`./inter.woff2`,import.meta.url)');

        // A renamed duplicate keeps working, a made-up path stays text.
        expect(rewriteJs('a("./models/logo.png");b("assets/missing.css")', 'assets/main-def.js', plan))
            .toBe('a("./assets--models--logo.png");b("assets/missing.css")');

        // Site-relative paths ("assets/x.js") are found too.
        expect(rewriteJs('load("assets/images/hero.jpg")', 'assets/main-def.js', plan)).toBe('load("./hero.jpg")');
    });
});

describe('url localizer', () => {
    it('uses asset tokens for files and page tokens for pages', () => {
        expect(localizeUrl('./assets/images/hero.jpg', context)).toBe('[[MKL_ASSET:hero.jpg]]');
        expect(localizeUrl('about.html#team', context)).toBe('[[MKL_PAGE:about]]#team');
        expect(localizeUrl('https://example.com/a.png', context)).toBe('https://example.com/a.png');
        expect(localizeUrl('./assets/missing.png', context)).toBe('./assets/missing.png');
        expect(localizeUrl('./', context)).toBe('[[MKL_PAGE:index]]');
        expect(localizeUrl('/#pricing', context)).toBe('[[MKL_PAGE:index]]#pricing');
        expect(createPageHref(new Map())('index')).toBe('{{ routes.root_url }}');
    });

    it('localizes attributes, srcset and inline styles', () => {
        const html = localizeHtml(
            '<img src="./assets/images/hero.jpg" srcset="./assets/images/hero.jpg 1x, ./assets/images/logo.png 2x">'
            + '<div style="background:url(./assets/images/hero.jpg)"></div><a href="about.html">x</a>',
            context,
        );

        expect(html).toContain('src="[[MKL_ASSET:hero.jpg]]"');
        expect(html).toContain('[[MKL_ASSET:logo.png]] 2x');
        expect(html).toContain('url([[MKL_ASSET:hero.jpg]])');
        expect(html).toContain('href="[[MKL_PAGE:about]]"');
    });

    it('survives the compiler and becomes Liquid afterwards', () => {
        const route = planShopifyPage('page', shopifyTarget.routes).route;
        const html = localizeHtml('<img src="./assets/images/hero.jpg"><p>{{ not liquid }}</p><a href="about.html">a</a>', context);

        const { markup } = compileSemanticHtml(html, { target: shopifyTarget, route, source: 't' });

        const plans = new Map([['about', planShopifyPage('page-about', shopifyTarget.routes)]]);
        const out = resolveTokens(markup, createPageHref(plans));

        expect(out).toContain(`src="{{ 'hero.jpg' | asset_url }}"`);
        expect(out).toContain(`{{ '{{' }} not liquid }}`);
        expect(out).toContain(`href="{{ routes.root_url | remove_last: '/' }}/pages/about"`);
    });
});

describe('page plan', () => {
    it('routes known folders and turns the others into alternate page templates', () => {
        const table = loadRoutes(root, shopifyTarget).table;

        expect(planShopifyPage('product', table).route.template).toBe('templates/product.json');
        expect(planShopifyPage('index', table).route.template).toBe('templates/page.index.json');

        const about = planShopifyPage('about', table);

        expect(about.matched).toBe(false);
        expect(about.route.template).toBe('templates/page.about.json');
        expect(about.route.name).toBe('page.about');
    });

    it('rejects names Shopify would refuse', () => {
        expect(() => planShopifyPage('about us', shopifyTarget.routes)).toThrow(/letters, digits/);
    });
});

function source(name: string, html: string, css: string[] = [], js: string[] = []): ShopifyPageSource {
    const plan = planShopifyPage(name, shopifyTarget.routes);
    const result = compileSemanticHtml(html, { target: shopifyTarget, route: plan.route, source: name, onWarning: () => undefined });

    return {
        page: { slug: name, bodyClass: 'page', seo: {} } as never,
        plan,
        markup: result.markup,
        cssHrefs: css,
        jsHrefs: js,
        reports: result.reports,
        settings: [],
        notes: [],
    };
}

describe('writeTheme', () => {
    it('writes a theme with templates, sections, groups, layout and settings', () => {
        const themeDir = path.join(root, 'theme');

        const pages = [
            source('parts-header', '<header><a data-slot="logo"></a><nav data-slot="nav"><ul><li><a href="#">x</a></li></ul></nav></header>', ['./assets/site-abc.css'], ['./assets/main-def.js']),
            source('parts-footer', '<footer><p>Footer</p></footer>', ['./assets/site-abc.css'], ['./assets/main-def.js']),
            source('index', '<h1>Home</h1>', ['./assets/site-abc.css'], ['./assets/main-def.js']),
            source('product', '<h1 data-slot="title"></h1>', ['./assets/site-abc.css'], ['./assets/main-def.js']),
            source('about', '<h1>About</h1>', ['./assets/site-abc.css', './assets/images/hero.jpg'.replace('images/hero.jpg', 'site-abc.css')], ['./assets/main-def.js', './assets/chunk-1.js']),
            source('snippets-icon', '<svg></svg>'),
        ];

        const project: ShopifyProject = { pages, assets: context.assets };

        const site = { root, name: 'acme', title: 'Acme', config: {}, paths: { dist } } as unknown as SiteContext;

        writeTheme({
            site,
            themeDir,
            project,
            info: { slug: 'acme', title: 'Acme', version: '1.0.0', author: 'Me', documentationUrl: 'https://a.b', supportUrl: 'https://a.b' },
        });

        const read = (file: string) => fs.readFileSync(path.join(themeDir, file), 'utf8');
        const readJson = (file: string) => JSON.parse(read(file));

        // Templates point to a section, sections carry a schema.
        expect(readJson('templates/product.json')).toEqual({
            sections: { main: { type: 'main-product', settings: {} } },
            order: ['main'],
        });
        expect(readJson('templates/page.about.json').sections.main.type).toBe('main-page-about');
        expect(read('sections/main-product.liquid')).toContain('{{ product.title | escape }}');
        expect(read('sections/main-product.liquid')).toMatch(/\{% schema %\}[\s\S]*"name": "Product"[\s\S]*\{% endschema %\}/);
        expect(read('snippets/icon.liquid')).toBe('<svg></svg>\n');

        // Header / footer are section groups.
        expect(readJson('sections/header-group.json')).toMatchObject({ type: 'header', order: ['header'] });
        expect(readJson('sections/footer-group.json')).toMatchObject({ type: 'footer', order: ['footer'] });
        expect(fs.existsSync(path.join(themeDir, 'sections/header.liquid'))).toBe(true);

        // Layout: required objects, shared assets once, own assets under a condition.
        const layout = read('layout/theme.liquid');

        expect(layout).toContain('{{ content_for_header }}');
        expect(layout).toContain('{{ content_for_layout }}');
        expect(layout).toContain("{% sections 'header-group' %}");
        expect(layout).toContain("{% sections 'footer-group' %}");
        expect(layout.match(/site-abc\.css/g)).toHaveLength(1);
        expect(layout).toContain(`{%- if template.name == 'page' and template.suffix == 'about' -%}`);
        expect(layout).toContain(`'chunk-1.js' | asset_url`);
        expect(layout.indexOf('chunk-1.js')).toBeGreaterThan(layout.indexOf("template.suffix == 'about'"));
        expect(fs.existsSync(path.join(themeDir, 'layout/password.liquid'))).toBe(true);

        // Settings: theme_info plus the logo used by the header.
        const settings = readJson('config/settings_schema.json');

        expect(settings[0]).toMatchObject({ name: 'theme_info', theme_name: 'Acme' });
        expect(settings[1].settings[0]).toMatchObject({ type: 'image_picker', id: 'logo' });

        // Assets are flat and the css was rewritten.
        const assets = fs.readdirSync(path.join(themeDir, 'assets'));

        expect(assets.every((file) => fs.statSync(path.join(themeDir, 'assets', file)).isFile())).toBe(true);
        expect(read('assets/site-abc.css')).toContain('url(inter.woff2)');
    });

    it('names sections and groups', () => {
        expect(sectionNameOf('page.about')).toBe('main-page-about');

        const groups = groupSections([
            source('parts-announcement', '<p>x</p>'),
            source('parts-header', '<header></header>'),
            source('parts-footer', '<footer></footer>'),
            source('parts-banner', '<div></div>'),
        ]);

        expect(groups).toEqual({
            header: ['announcement', 'header'],
            footer: ['footer'],
            loose: ['banner'],
        });
    });
});

describe('theme name', () => {
    it('keeps a name that fits, else uses the slug with a capital letter, never over 25', async () => {
        const { fitThemeName, MAX_THEME_NAME } = await import('../theme-info.ts');

        expect(MAX_THEME_NAME).toBe(25);
        expect(fitThemeName('Acme Store', 'acme')).toBe('Acme Store');
        expect(fitThemeName('x'.repeat(25), 'x')).toHaveLength(25);

        // 29 characters: too long for Shopify.
        expect(fitThemeName('Makelier Template Marketplace', 'official')).toBe('Official');
        expect(fitThemeName('Makelier Template Marketplace', 'my-big-store')).toBe('My big store');

        // Even the slug can be long: cut at a word end, then hard.
        expect(fitThemeName('A'.repeat(40), 'a-very-long-theme-slug-name-here')).toBe('A very long theme slug');
        expect(fitThemeName('A'.repeat(40), 'abcdefghijklmnopqrstuvwxyz0123')).toHaveLength(25);
    });
});

describe('section names', () => {
    it('keeps the name of a section within what the theme editor accepts (25 characters)', () => {
        expect(fitSchemaName('Product')).toBe('Product');
        expect(fitSchemaName('Customers Activate Account')).toBe('Customers Activate');
        expect(fitSchemaName('A'.repeat(40))).toHaveLength(25);
    });
});
