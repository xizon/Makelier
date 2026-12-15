import path from 'node:path';

import type { AlternateTemplate } from './theme-exporter.ts';

const PORT = 9292;

/** Address of an example page that uses the alternate template. */
function example(item: AlternateTemplate): string {
    const base = `http://127.0.0.1:${PORT}`;

    switch (item.family) {
        case 'page':
            return `${base}/pages/${item.suffix}?view=${item.suffix}`;
        case 'product':
            return `${base}/products/<product-handle>?view=${item.suffix}`;
        case 'collection':
            return `${base}/collections/<collection-handle>?view=${item.suffix}`;
        case 'blog':
            return `${base}/blogs/<blog-handle>?view=${item.suffix}`;
        default:
            return `${base}/blogs/<blog-handle>/<article-handle>?view=${item.suffix}`;
    }
}

/**
 * What to type to try the exported theme. Printed after the export, and
 * written the same way in docs/en/shopify-theme.md.
 */
export function formatNextSteps(options: {
    themeDir: string;
    projectRoot: string;
    alternates: AlternateTemplate[];
    docDir?: string;
}): string {
    const relative = path.relative(options.projectRoot, options.themeDir) || '.';
    const pages = options.alternates.filter((item) => item.family === 'page');

    const lines = [
        '',
        '[Makelier] Try it with Shopify CLI:',
        '',
        '    shopify auth login',
        `    cd ${relative}`,
        '    shopify theme dev --store <your-store>.myshopify.com',
        '',
        '  The preview asks for the store password: Shopify admin > Online Store > Preferences >',
        '  Password protection > Password (set one and save).',
        '',
        `  Home page:  http://127.0.0.1:${PORT}   (fixed template; the pages of the Site are opened with /pages/<slug>?view=<slug>)`,
    ];

    if (options.alternates.length > 0) {
        lines.push(
            '',
            '  Alternate templates are opened with ?view=<name>. A page must exist in the admin first',
            '  (Sales channels > Online Store > Pages, handle = the name):',
            ...options.alternates.map((item) => `    ${item.template.padEnd(34)} ${example(item)}`),
        );
    }

    if (pages.length === 0 && options.alternates.length === 0) {
        lines.push('', '  Other pages need a page, product or collection in the store admin first.');
    }

    if (options.docDir) {
        lines.push('', `  Documentation: ${path.relative(options.projectRoot, options.docDir) || '.'}/index.html`);
    }

    return lines.join('\n');
}
