import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { planAssets } from '../assets.ts';
import { extractSettings, humanize, resolveSettingTokens } from '../settings.ts';
import { localizeHtml, type LocalizeContext } from '../url-localizer.ts';

import type { DiscoveredBlock } from '../../../core/utils/types.ts';

let root: string;
let context: LocalizeContext;

beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-settings-'));
    fs.mkdirSync(path.join(root, 'assets/images'), { recursive: true });
    fs.writeFileSync(path.join(root, 'assets/images/hero.png'), 'png');

    context = { distDir: root, assets: planAssets(root), pageFiles: new Map() };
});

afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const block = (name: string, attributes: Record<string, unknown>): DiscoveredBlock => ({
    componentName: name,
    componentDir: '',
    templatePath: '',
    manifest: { name } as never,
    config: { name, attributes: attributes as never },
});

const run = (html: string, attributes: Record<string, unknown>, values: Record<string, unknown>, name = 'Hero') => extractSettings(
    localizeHtml(html, context),
    [{ id: `${name}-001`, name, attributes: values }],
    [block(name, attributes)],
    context,
);

const ids = (settings: Array<{ id?: string }>) => settings.filter((item) => item.id).map((item) => item.id);

describe('extractSettings', () => {
    it('turns a text prop into a setting and its place into a token', () => {
        const { html, settings } = run(
            '<section data-block-id="Hero-001"><h1>Welcome</h1><a title="Go">Start</a></section>',
            { title: { type: 'string' }, cta: { type: 'string', label: 'Button text', help: 'Shown on the button' } },
            { title: 'Welcome', cta: 'Start' },
        );

        expect(settings[0]).toEqual({ type: 'header', content: 'Hero 001' });
        expect(settings[1]).toEqual({ type: 'text', id: 'hero_001__title', label: 'Title', default: 'Welcome' });
        expect(settings[2]).toMatchObject({ id: 'hero_001__cta', label: 'Button text', info: 'Shown on the button', default: 'Start' });
        expect(html).toContain('<h1>[[MKL_SET:hero_001__title|text]]</h1>');
        expect(html).toContain('>[[MKL_SET:hero_001__cta|text]]</a>');
    });

    it('finds values in attributes too (alt, placeholder, href)', () => {
        const { html } = run(
            '<div data-block-id="Hero-001"><img alt="Team photo"><a href="https://example.com/x">x</a></div>',
            { alt: { type: 'string' }, link: { type: 'string' } },
            { alt: 'Team photo', link: 'https://example.com/x' },
        );

        expect(html).toContain('alt="[[MKL_SET:hero_001__alt|text]]"');
        expect(html).toContain('href="[[MKL_SET:hero_001__link|raw]]"'.replace('|raw', '|text'));
    });

    it('uses textarea for long text, html for markup, and keeps line breaks', () => {
        const { html, settings } = run(
            '<div data-block-id="Hero-001"><p>Line one\nLine two</p><div class="rich"><b>Bold</b> text</div></div>',
            { about: { type: 'textarea' }, rich: { type: 'html' } },
            { about: 'Line one\nLine two', rich: '<b>Bold</b> text' },
        );

        expect(settings.find((item) => item.id === 'hero_001__about')).toMatchObject({ type: 'textarea', default: 'Line one\nLine two' });
        expect(settings.find((item) => item.id === 'hero_001__rich')).toMatchObject({ type: 'html', default: '<b>Bold</b> text' });
        expect(html).toContain('[[MKL_SET:hero_001__about|area]]');
        expect(html).toContain('<div class="rich">[[MKL_SET:hero_001__rich|html]]</div>');
    });

    it('offers an image picker and keeps the built image as the fallback', () => {
        const { html, settings } = run(
            '<div data-block-id="Hero-001" style="background:url(./assets/images/hero.png)"><img src="./assets/images/hero.png"></div>',
            { picture: { type: 'image' } },
            { picture: './assets/images/hero.png' },
        );

        expect(settings[1]).toEqual({ type: 'image_picker', id: 'hero_001__picture', label: 'Picture' });
        expect(html).toContain('src="[[MKL_SET:hero_001__picture|image|hero.png]]"');
        expect(html).toContain('url([[MKL_SET:hero_001__picture|image|hero.png]])');

        const liquid = resolveSettingTokens('[[MKL_SET:hero_001__picture|image|hero.png]]');

        expect(liquid).toBe(
            `{%- if section.settings.hero_001__picture != blank -%}{{ section.settings.hero_001__picture | image_url: width: 2000 }}{%- else -%}{{ 'hero.png' | asset_url }}{%- endif -%}`,
        );
    });

    it('offers a color picker for hex colors, also inside style attributes', () => {
        const { html, settings } = run(
            '<div data-block-id="Hero-001" style="background:#112233;color:red"></div>',
            { bg: { type: 'color' } },
            { bg: '#112233' },
        );

        expect(settings[1]).toMatchObject({ type: 'color', default: '#112233' });
        expect(html).toContain('background:[[MKL_SET:hero_001__bg|raw]];color:red');
    });

    it('makes one setting for each field of an array of objects', () => {
        const { html, settings } = run(
            '<ul data-block-id="Hero-001"><li><b>Fast</b><i>Very</i></li><li><b>Safe</b><i>Always</i></li></ul>',
            { items: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, note: { type: 'string' } } } } },
            { items: [{ name: 'Fast', note: 'Very' }, { name: 'Safe', note: 'Always' }] },
        );

        expect(ids(settings)).toEqual([
            'hero_001__items_0_name', 'hero_001__items_0_note', 'hero_001__items_1_name', 'hero_001__items_1_note',
        ]);
        expect(settings.find((item) => item.id === 'hero_001__items_1_name')?.label).toBe('Items › 2 › Name');
        expect(html).toContain('<b>[[MKL_SET:hero_001__items_1_name|text]]</b>');
    });

    it('gives equal texts their own places, in order', () => {
        const { html } = run(
            '<div data-block-id="Hero-001"><h2>Pricing</h2><small>Pricing</small></div>',
            { title: { type: 'string' }, eyebrow: { type: 'string' } },
            { title: 'Pricing', eyebrow: 'Pricing' },
        );

        expect(html).toContain('<h2>[[MKL_SET:hero_001__title|text]]</h2>');
        expect(html).toContain('<small>[[MKL_SET:hero_001__eyebrow|text]]</small>');
    });

    it('does not reach into a nested component', () => {
        const result = extractSettings(
            '<div data-block-id="Outer-001"><h1>Hello</h1><div data-block-id="Inner-001"><h1>Hello</h1></div></div>',
            [{ id: 'Outer-001', name: 'Outer', attributes: { title: 'Hello' } }],
            [block('Outer', { title: { type: 'string' } })],
            context,
        );

        expect(result.html.match(/MKL_SET/g)).toHaveLength(1);
        expect(result.html).toContain('<div data-block-id="Inner-001"><h1>Hello</h1></div>');
    });

    it('leaves numbers, choices and links inside the site as built, and says so', () => {
        const { html, settings, notes } = run(
            '<section data-block-id="Hero-001" class="dark"><a href="./pricing.html">Pricing</a><span>3</span></section>',
            { threshold: { type: 'number' }, theme: { type: 'string', enum: ['dark'] }, href: { type: 'string' }, missing: { type: 'string' } },
            { threshold: 3, theme: 'dark', href: './pricing.html', missing: 'Not shown anywhere' },
        );

        expect(settings).toEqual([]);
        expect(html).not.toContain('MKL_SET');
        expect(notes.join(' ')).toMatch(/threshold \(number\)/);
        expect(notes.join(' ')).toMatch(/links inside the site/);
        expect(notes.join(' ')).toMatch(/not found in the markup/);
    });

    it('does nothing for components without an instance on the page', () => {
        const result = extractSettings('<p>Hi</p>', [{ id: 'Hero-001', name: 'Hero', attributes: { a: 'Hi' } }], [block('Hero', { a: { type: 'string' } })], context);

        expect(result).toEqual({ html: '<p>Hi</p>', settings: [], notes: [] });
    });
});

describe('tokens and labels', () => {
    it('turns every token into Liquid', () => {
        expect(resolveSettingTokens('[[MKL_SET:a_1|text]]')).toBe('{{ section.settings.a_1 | escape }}');
        expect(resolveSettingTokens('[[MKL_SET:a_1|area]]')).toBe('{{ section.settings.a_1 | escape | newline_to_br }}');
        expect(resolveSettingTokens('[[MKL_SET:a_1|html]]')).toBe('{{ section.settings.a_1 }}');
        expect(resolveSettingTokens('[[MKL_SET:a_1|raw]]')).toBe('{{ section.settings.a_1 }}');
    });

    it('splits camel case into words', () => {
        expect(humanize('brandName')).toBe('Brand Name');
        expect(humanize('cta_label')).toBe('Cta label');
        expect(humanize('BrandHref')).toBe('Brand Href');
    });
});
