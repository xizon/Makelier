import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';


import {
    localizeCssUrls,
    localizeHtml,
    localizeUrl,
    localizeValue,
    type LocalizeContext,
} from '../../../core/export/wp-theme/html-localizer.ts';

let root: string;
let context: LocalizeContext;

beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-loc-'));
    fs.mkdirSync(path.join(root, 'dist/assets/images'), { recursive: true });
    fs.writeFileSync(path.join(root, 'dist/assets/images/a.png'), 'x');
    fs.writeFileSync(path.join(root, 'secret.txt'), 'x');

    context = {
        distDir: path.join(root, 'dist'),
        pageFiles: new Map([['about.html', 'about'], ['index.html', 'index']]),
    };
});

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('localizeUrl', () => {
    it('turns an existing dist file into a theme URL token', () => {
        expect(localizeUrl('./assets/images/a.png', context))
            .toBe('{{MKL_THEME_URI}}/assets/site/assets/images/a.png');
        expect(localizeUrl('/assets/images/a.png?v=1', context))
            .toBe('{{MKL_THEME_URI}}/assets/site/assets/images/a.png?v=1');
    });

    it('turns links to other pages into page tokens and keeps the hash', () => {
        expect(localizeUrl('about.html', context)).toBe('{{MKL_PAGE:about}}');
        expect(localizeUrl('./about.html#team', context)).toBe('{{MKL_PAGE:about}}#team');
        expect(localizeUrl('/index.html', context)).toBe('{{MKL_PAGE:index}}');
    });

    it('leaves external, anchor, special and unknown values alone', () => {
        for (const value of [
            'https://example.com/a.png',
            '//cdn.example.com/a.png',
            '#top',
            'mailto:a@b.c',
            'tel:123',
            'data:image/png;base64,AAAA',
            './missing.png',
            '',
        ]) {
            expect(localizeUrl(value, context)).toBe(value);
        }
    });

    it('never reads outside dist/', () => {
        expect(localizeUrl('../secret.txt', context)).toBe('../secret.txt');
        expect(localizeUrl('./../secret.txt', context)).toBe('./../secret.txt');
    });
});

describe('localizeHtml', () => {
    it('rewrites src, href, poster, srcset and inline styles', () => {
        const html = localizeHtml(
            '<a href="about.html#x"><img src="./assets/images/a.png"'
            + ' srcset="./assets/images/a.png 1x, ./assets/images/a.png 2x"></a>'
            + '<video poster="/assets/images/a.png"></video>'
            + '<div style="background:url(\'./assets/images/a.png\')"></div>',
            context,
        );

        const url = '{{MKL_THEME_URI}}/assets/site/assets/images/a.png';

        expect(html).toContain('href="{{MKL_PAGE:about}}#x"');
        expect(html).toContain(`src="${url}"`);
        expect(html).toContain(`srcset="${url} 1x, ${url} 2x"`);
        expect(html).toContain(`poster="${url}"`);
        expect(html).toContain(`url('${url}')`);
    });

    it('keeps other attributes, such as data-block-id', () => {
        expect(localizeHtml('<p data-block-id="hero-001" class="a">x</p>', context))
            .toBe('<p data-block-id="hero-001" class="a">x</p>');
    });

    it('localizes url() in <style> elements', () => {
        expect(localizeHtml('<style>a{background:url(./assets/images/a.png)}</style>', context))
            .toContain('url({{MKL_THEME_URI}}/assets/site/assets/images/a.png)');
    });
});

describe('localizeCssUrls', () => {
    it('handles quoted and unquoted urls', () => {
        const out = localizeCssUrls('a{b:url("./assets/images/a.png")}c{d:url(https://x/y.png)}', context);

        expect(out).toContain('url("{{MKL_THEME_URI}}/assets/site/assets/images/a.png")');
        expect(out).toContain('url(https://x/y.png)');
    });
});

describe('localizeValue', () => {
    it('walks attribute trees, markup strings and slots', () => {
        const result = localizeValue(
            {
                image: './assets/images/a.png',
                title: 'Hello',
                count: 3,
                flag: true,
                nothing: null,
                items: [{ photo: '/assets/images/a.png', link: 'about.html' }],
                children: '<img src="./assets/images/a.png">',
            },
            context,
        );

        const url = '{{MKL_THEME_URI}}/assets/site/assets/images/a.png';

        expect(result).toEqual({
            image: url,
            title: 'Hello',
            count: 3,
            flag: true,
            nothing: null,
            items: [{ photo: url, link: '{{MKL_PAGE:about}}' }],
            children: `<img src="${url}">`,
        });
    });

    it('does not change plain text', () => {
        expect(localizeValue('a < b and c', context)).toBe('a < b and c');
    });
});
