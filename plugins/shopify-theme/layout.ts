import path from 'node:path';

import { templateParts } from './page-plan.ts';
import type { AssetPlan } from './assets.ts';
import type { ShopifyPageSource } from './project-collector.ts';

/** dist-relative href ("./assets/a.css") → flat asset name, or null. */
export function assetName(href: string, assets: AssetPlan): string | null {
    const relative = path.posix.normalize(href.replace(/^\.?\/+/, ''));

    return assets.files.get(relative) ?? null;
}

/** Liquid condition that is true on the template of the page. */
export function templateCondition(routeName: string): string {
    const { family, suffix } = templateParts(routeName);

    return suffix
        ? `template.name == '${family}' and template.suffix == '${suffix}'`
        : `template.name == '${family}' and template.suffix == blank`;
}

const stylesheet = (name: string): string => `{{ '${name}' | asset_url | stylesheet_tag }}`;
const script = (name: string): string => `<script src="{{ '${name}' | asset_url }}" type="module"></script>`;

interface Resolved {
    css: string[];
    js: string[];
}

function resolve(source: ShopifyPageSource, assets: AssetPlan, warn: (m: string) => void): Resolved {
    const pick = (hrefs: string[]): string[] => hrefs.flatMap((href) => {
        const name = assetName(href, assets);

        if (!name) {
            warn(`pages/${source.page.slug}: "${href}" is not in dist/; it is not loaded.`);
        }

        return name ? [name] : [];
    });

    return { css: [...pick(source.cssHrefs), ...(source.extraCss ?? [])], js: pick(source.jsHrefs) };
}

export interface LayoutOptions {
    title: string;
    pages: ShopifyPageSource[];
    assets: AssetPlan;

    /** File names (in assets/) of plain scripts that set a global, loaded first. */
    externals: string[];

    /** File names (in assets/) of the small scripts of the slots in use. */
    runtime: string[];

    headerGroup: boolean;
    footerGroup: boolean;
    warn: (message: string) => void;
}

/**
 * layout/theme.liquid
 *
 * What every page needs (shared chunks, the header and footer) is loaded
 * everywhere; what only some templates need is loaded under a
 * `template.name` condition.
 */
export function generateLayout(options: LayoutOptions): string {
    const { pages, assets, warn } = options;

    const templates = pages.filter((item) => item.plan.route.kind === 'template' && templateParts(item.plan.route.name).family !== 'password');
    const frame = pages.filter((item) => item.plan.route.kind === 'section');

    const resolved = new Map(pages.map((item) => [item, resolve(item, assets, warn)]));

    const everywhere = (pick: (r: Resolved) => string[]): string[] => {
        const sets = templates.map((item) => pick(resolved.get(item)!));
        const shared = sets.length > 0 ? sets[0].filter((name) => sets.every((set) => set.includes(name))) : [];
        const frameFiles = frame.flatMap((item) => pick(resolved.get(item)!));

        return [...new Set([...shared, ...frameFiles])];
    };

    const css = everywhere((r) => r.css);
    const js = everywhere((r) => r.js);

    const perTemplate = templates.flatMap((item) => {
        const own = resolved.get(item)!;
        const lines = [
            ...own.css.filter((name) => !css.includes(name)).map(stylesheet),
            ...own.js.filter((name) => !js.includes(name)).map(script),
        ];

        return lines.length > 0
            ? [`  {%- if ${templateCondition(item.plan.route.name)} -%}`, ...lines.map((line) => `    ${line}`), '  {%- endif -%}']
            : [];
    });

    const bodyClass = templates
        .filter((item) => item.page.bodyClass && item.page.bodyClass !== 'page')
        .map((item) => `{% if ${templateCondition(item.plan.route.name)} %} ${item.page.bodyClass}{% endif %}`)
        .join('');

    return [
        '<!doctype html>',
        '<html lang="{{ request.locale.iso_code }}">',
        '<head>',
        '  <meta charset="utf-8">',
        '  <meta http-equiv="X-UA-Compatible" content="IE=edge">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1">',
        '  <link rel="canonical" href="{{ canonical_url }}">',
        '',
        '  <title>',
        '    {{ page_title }}',
        '    {%- if current_tags %} &ndash; tagged "{{ current_tags | join: \', \' }}"{% endif -%}',
        '    {%- if current_page != 1 %} &ndash; Page {{ current_page }}{% endif -%}',
        '    {%- unless page_title contains shop.name %} &ndash; {{ shop.name }}{% endunless -%}',
        '  </title>',
        '  {%- if page_description %}',
        '  <meta name="description" content="{{ page_description | escape }}">',
        '  {%- endif %}',
        '',
        '  {{ content_for_header }}',
        '',
        ...options.externals.map((name) => `  <script src="{{ '${name}' | asset_url }}" defer></script>`),
        ...css.map((name) => `  ${stylesheet(name)}`),
        ...js.map((name) => `  ${script(name)}`),
        ...options.runtime.map((name) => `  <script src="{{ '${name}' | asset_url }}" defer></script>`),
        ...perTemplate,
        '</head>',
        '',
        `<body class="template-{{ template.name | handleize }}${bodyClass}">`,
        options.headerGroup ? "  {% sections 'header-group' %}" : '',
        '',
        '  <div id="MainContent">',
        '    {{ content_for_layout }}',
        '  </div>',
        '',
        options.footerGroup ? "  {% sections 'footer-group' %}" : '',
        '</body>',
        '</html>',
        '',
    ].filter((line, index, all) => !(line === '' && all[index - 1] === '')).join('\n');
}

/** layout/password.liquid: the page of a store that is not open yet. No header, no footer. */
export function generatePasswordLayout(source: ShopifyPageSource | undefined, assets: AssetPlan, warn: (m: string) => void): string {
    const files = source ? resolve(source, assets, warn) : { css: [], js: [] };

    return [
        '<!doctype html>',
        '<html lang="{{ request.locale.iso_code }}">',
        '<head>',
        '  <meta charset="utf-8">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1">',
        '  <title>{{ shop.name }}</title>',
        '  {{ content_for_header }}',
        ...files.css.map((name) => `  ${stylesheet(name)}`),
        ...files.js.map((name) => `  ${script(name)}`),
        '</head>',
        '<body class="template-password">',
        '  {{ content_for_layout }}',
        '</body>',
        '</html>',
        '',
    ].join('\n');
}
