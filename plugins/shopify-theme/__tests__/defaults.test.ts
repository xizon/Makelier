import { afterEach, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { compileSemanticHtml, shopifyTarget } from '../../../core/engines/semantic-html/index.ts';

import { planAssets } from '../assets.ts';
import { createDefaultPages } from '../project-collector.ts';
import { formatNextSteps } from '../next-steps.ts';
import { planShopifyPage } from '../page-plan.ts';
import { writeTheme } from '../theme-exporter.ts';

import type { SiteContext } from '../../../core/utils/types.ts';

const dirs: string[] = [];

afterEach(() => {
    dirs.splice(0).forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }));
});

function theme(pages: Array<[string, string]>, title = 'Acme Store', all = true) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-defaults-'));

    dirs.push(root);
    fs.mkdirSync(path.join(root, 'dist/assets'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist/assets/a.css'), 'a{}');

    const sources = pages.map(([name, html]) => {
        const plan = planShopifyPage(name, shopifyTarget.routes);
        const result = compileSemanticHtml(html, { target: shopifyTarget, route: plan.route, source: name });

        return {
            page: { slug: name, bodyClass: 'page', seo: {} } as never,
            plan,
            markup: result.markup,
            cssHrefs: ['./assets/a.css'],
            jsHrefs: [],
            reports: result.reports,
            settings: [],
            notes: [],
        };
    });

    const themeDir = path.join(root, 'theme');

    // Like the collector: the Site's pages, then the defaults for what is missing.
    const complete = [...sources, ...createDefaultPages(sources, shopifyTarget.routes, all)];

    const written = writeTheme({
        site: { root, name: 'acme', title, config: {}, paths: { dist: path.join(root, 'dist') } } as unknown as SiteContext,
        themeDir,
        project: { pages: complete, assets: planAssets(path.join(root, 'dist')), defaults: all },
        info: { slug: 'acme', title, version: '1.0.0', author: 'Me', documentationUrl: 'https://a.b', supportUrl: 'https://a.b' },
    });

    const read = (file: string) => fs.readFileSync(path.join(themeDir, file), 'utf8');

    return { themeDir, written, read, json: (file: string) => JSON.parse(read(file)), exists: (file: string) => fs.existsSync(path.join(themeDir, file)) };
}

/** Every template Shopify's Online Store 2.0 uses, which a theme must have. */
const STANDARD_TEMPLATES = [
    'index', 'product', 'collection', 'list-collections', 'cart', 'page', 'blog', 'article', 'search', '404', 'password',
    'customers/login', 'customers/register', 'customers/account', 'customers/order', 'customers/addresses',
    'customers/reset_password', 'customers/activate_account',
];

describe('default templates', () => {
    it('gives a Site with one page a complete theme, like the WordPress export does', () => {
        const { exists, json, written } = theme([['pricing', '<h1>Pricing</h1>']]);

        for (const name of STANDARD_TEMPLATES) {
            expect(exists(`templates/${name}.json`), name).toBe(true);
        }

        expect(exists('templates/gift_card.liquid')).toBe(true);
        expect(exists('sections/header-group.json')).toBe(true);
        expect(exists('sections/footer-group.json')).toBe(true);
        expect(exists('sections/header.liquid')).toBe(true);
        expect(exists('assets/mkl-defaults.css')).toBe(true);

        // The Site's own page stays what it is.
        expect(json('templates/page.pricing.json').sections.main.type).toBe('main-page-pricing');
        expect(written.generated).toHaveLength(21);
        expect(written.generated).not.toContain('templates/page.pricing.json');
    });

    it('fills each default from slots, so it works without any work from the developer', () => {
        const { read } = theme([['pricing', '<h1>Pricing</h1>']]);

        expect(read('sections/main-product.liquid')).toContain(`{%- form 'product', product, class: 'mkl-product__form' -%}`);
        expect(read('sections/main-collection.liquid')).toContain('{%- paginate collection.products by 12 -%}');
        expect(read('sections/main-cart.liquid')).toContain('name="checkout"');
        expect(read('sections/main-customers-login.liquid')).toContain(`{%- form 'customer_login', class: 'mkl-form' -%}`);
        expect(read('sections/main-password.liquid')).toContain(`{%- form 'storefront_password', class: 'mkl-form' -%}`);
        expect(read('sections/main-customers-addresses.liquid')).toContain(`{%- form 'customer_address', customer.new_address`);
        expect(read('sections/header.liquid')).toContain(`linklists['main-menu']`);
        expect(read('sections/footer.liquid')).toContain(`linklists['footer']`);
    });

    it('shows the defaults with the styles of the Site and a base style of their own', () => {
        const { read } = theme([['pricing', '<h1>Pricing</h1>']]);
        const layout = read('layout/theme.liquid');

        // The Site's stylesheet is common to all its pages, so the default pages load it too.
        expect(layout.match(/a\.css/g)).toHaveLength(1);
        expect(layout).toContain(`'mkl-defaults.css' | asset_url`);
        expect(read('assets/mkl-defaults.css')).toContain('.mkl-grid');
    });

    it('never maps a page of the Site to the home page: the page called \"home\" is a page template', () => {
        const { json, read, exists } = theme([['home', '<h1>Welcome</h1>'], ['pricing', '<h1>Pricing</h1>']]);

        // Fixed home template, not the section of pages/home.
        expect(json('templates/index.json')).toEqual({
            sections: { main: { type: 'main-index', settings: {} } },
            order: ['main'],
        });

        // pages/home is previewed with /pages/home?view=home, like every other page.
        expect(json('templates/page.home.json').sections.main.type).toBe('main-page-home');
        expect(read('sections/main-page-home.liquid')).toContain('<h1>Welcome</h1>');
        expect(exists('sections/main-index.liquid')).toBe(true);
        expect(read('sections/main-index.liquid')).not.toContain('Welcome');
    });

    it('always writes the same home page, whatever the Site has', () => {
        const { json, read, written } = theme([['pricing', '<h1>Pricing</h1>']]);

        expect(json('templates/index.json')).toEqual({
            sections: { main: { type: 'main-index', settings: {} } },
            order: ['main'],
        });

        const home = read('sections/main-index.liquid');

        expect(home).toContain(`{%- for product in collections['all'].products limit: 8 -%}`);
        expect(home).toContain('{{ shop.name | escape }}');
        expect(home).toContain('"name": "Home"');
        expect(written.generated[0]).toBe('templates/index.json');
    });

    it('treats pages/index as a page template, not as the home page', () => {
        const { json, read, written } = theme([['index', '<h1>Mine</h1>']]);

        expect(json('templates/page.index.json').sections.main.type).toBe('main-page-index');
        expect(read('sections/main-page-index.liquid')).toContain('<h1>Mine</h1>');
        expect(json('templates/index.json').sections.main.type).toBe('main-index');
        expect(read('sections/main-index.liquid')).not.toContain('Mine');
        expect(written.alternates).toContainEqual({ template: 'templates/page.index.json', family: 'page', suffix: 'index' });
    });

    it('keeps the templates the Site has: no default is added for them', () => {
        const own = theme([['pricing', '<h1>Pricing</h1>'], ['page', '<h1 data-slot="title"></h1>'], ['product', '<h1 data-slot="title"></h1>']]);

        expect(own.written.generated).not.toContain('templates/page.json');
        expect(own.written.generated).not.toContain('templates/product.json');
        expect(own.written.generated).toContain('templates/cart.json');
        expect(own.read('sections/main-product.liquid')).not.toContain('mkl-product');
    });

    it('with defaults off, adds only the plain page and the fixed home page', () => {
        const { written, exists } = theme([['pricing', '<h1>Pricing</h1>']], 'Acme Store', false);

        expect(written.generated).toEqual(['templates/index.json', 'templates/page.json']);
        expect(exists('templates/cart.json')).toBe(false);
        expect(exists('templates/gift_card.liquid')).toBe(false);
    });

    it('lists the alternate templates with their ?view= name', () => {
        const { written, read } = theme([['pricing', '<h1>Pricing</h1>'], ['product-gift', '<h1 data-slot="title"></h1>']]);

        expect(written.alternates).toEqual([
            { template: 'templates/page.pricing.json', family: 'page', suffix: 'pricing' },
            { template: 'templates/product.gift.json', family: 'product', suffix: 'gift' },
        ]);
        expect(read('README.md')).toContain('`templates/page.pricing.json`  →  `?view=pricing`');
        expect(read('README.md')).toContain('shopify auth login');
    });

    it('writes a README with blank lines between its blocks', () => {
        const { read } = theme([['home', '<h1>x</h1>']]);

        expect(read('README.md')).toMatch(/# Acme Store\n\nShopify theme generated/);
        expect(read('README.md')).toMatch(/\n\n## Templates\n\n- /);
        expect(read('README.md')).not.toMatch(/\n\n\n/);
    });
});

describe('next steps', () => {
    it('prints the login, the store password and an address for each alternate page', () => {
        const text = formatNextSteps({
            themeDir: '/p/sites/shop/dist-shopify-theme/shop',
            projectRoot: '/p',
            alternates: [
                { template: 'templates/page.pricing.json', family: 'page', suffix: 'pricing' },
                { template: 'templates/product.gift.json', family: 'product', suffix: 'gift' },
            ],
        });

        expect(text).toContain('shopify auth login');
        expect(text).toContain('cd sites/shop/dist-shopify-theme/shop');
        expect(text).toContain('shopify theme dev --store <your-store>.myshopify.com');
        expect(text).toContain('Online Store > Preferences >');
        expect(text).toContain('Password protection');
        expect(text).toContain('http://127.0.0.1:9292/pages/pricing?view=pricing');
        expect(text).toContain('http://127.0.0.1:9292/products/<product-handle>?view=gift');
        expect(text).toContain('Sales channels > Online Store > Pages');
    });
});
