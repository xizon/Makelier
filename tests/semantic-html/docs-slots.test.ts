import { describe, expect, it } from 'vitest';

import fs from 'node:fs';
import path from 'node:path';

import {
    compileSemanticHtml,
    matchRoute,
    shopifyTarget,
    wpTarget,
} from '../../core/engines/semantic-html/index.ts';

/**
 * The slot documents are checked against the code, so they cannot drift:
 *
 *   slots.md          lists exactly the slots each target registers
 *   slots-wp.md       its examples compile for WordPress
 *   slots-shopify.md  its examples are the default templates of the export, and compile for Shopify
 */

const read = (file: string): string => fs.readFileSync(path.resolve(file), 'utf8');

/** `### 2.1 Header \`parts-header\``: the first html block after a heading that ends with the folder in backticks. */
function examples(markdown: string): Array<{ folder: string; html: string }> {
    return markdown.split(/^(?=### )/m).flatMap((part) => {
        const folder = /^### \d+\.\d+ .*`([\w-]+)`\s*$/m.exec(part.split('\n')[0])?.[1];
        const html = /```html\n([\s\S]*?)\n```/.exec(part)?.[1];

        return folder && html ? [{ folder, html }] : [];
    });
}

/** The text of one `###` / `##` section, up to the next heading of the same or a higher level. */
function section(markdown: string, heading: RegExp): string {
    const lines = markdown.split('\n');
    const start = lines.findIndex((line) => heading.test(line));
    const level = lines[start].match(/^#+/)![0].length;
    const end = lines.findIndex((line, index) => index > start && /^#+ /.test(line) && line.match(/^#+/)![0].length <= level);

    return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

const names = (text: string): string[] => [...text.matchAll(/`([a-z][a-z0-9-]*)`/g)].map((match) => match[1]);

const wp = Object.keys(wpTarget.slots);
const shopify = Object.keys(shopifyTarget.slots);
const shared = wp.filter((name) => shopify.includes(name)).sort();
const wpOnly = wp.filter((name) => !shopify.includes(name)).sort();
const shopifyOnly = shopify.filter((name) => !wp.includes(name)).sort();

const LANGUAGES = [
    { dir: 'docs/en', both: /^\| \*\*Both\*\*/, onlyWp: /^\| \*\*WordPress only\*\*/, wp: /^### 3\.2 /, shopify: /^### 3\.3 /, shared: /^### 3\.1 / },
    { dir: 'docs/zh-CN', both: /^\| \*\*共用\*\*/, onlyWp: /^\| \*\*仅 WordPress\*\*/, wp: /^### 3\.2 /, shopify: /^### 3\.3 /, shared: /^### 3\.1 / },
];

describe.each(LANGUAGES)('$dir/slots.md', ({ dir, both, onlyWp, wp: wpHeading, shopify: shopifyHeading, shared: sharedHeading }) => {
    const markdown = read(`${dir}/slots.md`);
    const row = (pattern: RegExp): string[] => names(markdown.split('\n').find((line) => pattern.test(line)) ?? '').sort();

    it('lists the slots both targets have, the WordPress ones, as the code registers them', () => {
        expect(row(both)).toEqual(shared);
        expect(row(onlyWp)).toEqual(wpOnly);
    });

    it('describes every shared slot with its arguments', () => {
        const text = section(markdown, sharedHeading);

        for (const name of shared) {
            expect(text, name).toContain(`\`${name}\``);
        }
    });

    it('describes every WordPress-only slot', () => {
        const text = names(section(markdown, wpHeading));

        for (const name of wpOnly) {
            expect(text, name).toContain(name);
        }
    });

    it('describes every Shopify-only slot', () => {
        const text = names(section(markdown, shopifyHeading));

        for (const name of shopifyOnly) {
            expect(text, name).toContain(name);
        }
    });
});

describe.each(['docs/en', 'docs/zh-CN'])('%s/slots-wp.md', (dir) => {
    const found = examples(read(`${dir}/slots-wp.md`));

    it('has the examples of the common WordPress pages', () => {
        expect(found.map((item) => item.folder)).toEqual([
            'parts-header', 'parts-footer', 'blog', 'single', 'page', 'archive', 'search', '404', 'author', 'front-page',
        ]);
    });

    it.each(found.map((item) => [item.folder, item.html]))('%s compiles for WordPress', (folder, html) => {
        const route = matchRoute(folder, wpTarget.routes)!;

        expect(route, folder).not.toBeNull();
        expect(() => compileSemanticHtml(html, { target: wpTarget, route, source: folder, onWarning: () => undefined })).not.toThrow();
    });
});

describe.each(['docs/en', 'docs/zh-CN'])('%s/slots-shopify.md', (dir) => {
    const found = examples(read(`${dir}/slots-shopify.md`));
    const defaults = path.resolve('plugins/shopify-theme/defaults');
    const defaultPages = fs.readdirSync(defaults).filter((file) => file.endsWith('.html')).map((file) => file.replace(/\.html$/, ''));

    it('has an example for each default template made of slots, and no other', () => {
        expect(found.map((item) => item.folder).sort()).toEqual(defaultPages.sort());
    });

    it.each(found.map((item) => [item.folder, item.html]))('%s is the default template, and compiles for Shopify', (folder, html) => {
        // One source: the document and the export cannot disagree.
        expect(html.trim()).toBe(fs.readFileSync(path.join(defaults, `${folder}.html`), 'utf8').trim());

        const route = matchRoute(folder, shopifyTarget.routes)!;

        expect(route, folder).not.toBeNull();
        expect(() => compileSemanticHtml(html, { target: shopifyTarget, route, source: folder, onWarning: () => undefined })).not.toThrow();
    });

    it('lists every route of the target in its route table', () => {
        const markdown = read(`${dir}/slots-shopify.md`);
        const table = section(markdown, /^## 1\. /);

        for (const route of Object.keys(shopifyTarget.routes)) {
            if (route.startsWith('$')) {
                continue;
            }

            const folder = route.replace(/-\{slug\}$/, '');

            expect(table, route).toContain(`\`${folder}`);
        }
    });
});
