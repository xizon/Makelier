/**
 * Slots of the page frame, shared with other targets: the name of the site,
 * its logo, the menu, the search form, a reusable part.
 */

import {
    attributesOf,
    classValue,
    define,
    firstDescendant,
    flag,
    liquidString,
    number,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';


const HOME = '{{ routes.root_url }}';

export const siteTitle = define(
    { args: { link: flag } },
    (ctx) => wrapElement(
        ctx,
        ctx.bool('link')
            ? `<a href="${HOME}">{{ shop.name | escape }}</a>`
            : '{{ shop.name | escape }}',
    ),
);

export const logo = define(
    { args: { width: number } },
    (ctx) => {
        const width = ctx.num('width', 200);

        // The exporter adds the `logo` setting to config/settings_schema.json.
        ctx.report('usesLogo', true);

        const image = [
            tagLiquid('if settings.logo'),
            `{{ settings.logo | image_url: width: ${width} | image_tag: loading: 'eager', alt: shop.name }}`,
            tagLiquid('else'),
            '{{ shop.name | escape }}',
            tagLiquid('endif'),
        ].join('');

        return ctx.tag === 'a'
            ? wrapElement(ctx, image, { omit: ['href'], extra: ` href="${HOME}"` })
            : wrapElement(ctx, `<a href="${HOME}">${image}</a>`);
    },
);

/** ` class="a b"` or "". */
const classAttribute = (value: string, extra = ''): string => {
    const all = `${value}${extra}`.trim();

    return all ? ` class="${all}"` : '';
};

/**
 * A menu of the store (Navigation in the admin): `nav menu:main-menu`.
 *
 * The markup of the page is the model: the classes of its first `ul`, `li`
 * and `a` are used for every level. Two levels are generated (Shopify menus
 * go deeper; add a level here if a theme needs it).
 */
export const nav = define(
    { args: { menu: text(undefined, '^[a-z0-9_-]+$') } },
    (ctx) => {
        const handle = ctx.str('menu', 'main-menu')!;
        const ul = classAttribute(classValue(firstDescendant(ctx, 'ul')));
        const liClass = classValue(firstDescendant(ctx, 'li'));
        const aClass = classValue(firstDescendant(ctx, 'a'));
        const menu = `linklists['${liquidString(handle)}']`;

        const item = (variable: string, children: string): string => [
            `<li class="${liClass}{% if ${variable}.active %} is-active{% endif %}">`,
            `<a href="{{ ${variable}.url }}"${classAttribute(aClass)}`
            + `{% if ${variable}.current %} aria-current="page"{% endif %}>`
            + `{{ ${variable}.title | escape }}</a>`,
            children,
            '</li>',
        ].join('');

        const level2 = [
            tagLiquid('if link.links.size > 0'),
            `<ul${ul}>`,
            tagLiquid('for child in link.links'),
            item('child', ''),
            tagLiquid('endfor'),
            '</ul>',
            tagLiquid('endif'),
        ].join('\n');

        const list = [
            `<ul${ul}>`,
            tagLiquid(`for link in ${menu}.links`),
            item('link', level2),
            tagLiquid('endfor'),
            '</ul>',
        ].join('\n');

        return wrapElement(ctx, `\n${list}\n`);
    },
);

/** The search form posts to the search page; the field is named `q`. */
export const searchForm = define({}, (ctx) => {
    const input = firstDescendant(ctx, 'input');

    if (input) {
        ctx.override(
            input,
            () => `<input${attributesOf(ctx, input, ['name', 'value'])} name="q" value="{{ search.terms | escape }}">`,
        );
    } else {
        ctx.warn('The "search-form" has no <input>; the form will not send a query.');
    }

    return wrapElement(ctx, ctx.children(), {
        omit: ['action', 'method'],
        extra: ' action="{{ routes.search_url }}" method="get" role="search"',
        tag: 'form',
    });
});

/** A snippet (`pages/snippets-<name>/`): `part name:<name>`. */
export const part = define(
    { args: { name: text(undefined, '^[a-z0-9_-]+$') } },
    (ctx) => {
        const name = ctx.str('name');

        if (!name) {
            return ctx.fail('"part" needs the snippet: part name:<name> (pages/snippets-<name>).');
        }

        return `{% render '${liquidString(name)}' %}`;
    },
);
