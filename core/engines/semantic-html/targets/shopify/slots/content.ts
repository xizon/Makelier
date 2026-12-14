/**
 * Fields of the thing a template shows: title, image, excerpt, content, ...
 *
 * Same names and arguments as the WordPress slots (shared vocabulary); only
 * the Liquid differs. What a field reads depends on the scope (the repeated
 * item of a loop) or on the template family (`product`, `article`, ...).
 */

import { subject, titleExpression, urlExpression } from '../context.ts';

import {
    define,
    flag,
    liquidString,
    number,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

const DATE_FORMATS: Record<string, string> = {
    long: '%B %-d, %Y',
    short: '%b %-d',
    numeric: '%Y-%m-%d',
};

/** Where each subject keeps its text. */
const BODY: Record<string, string> = {
    article: 'article.content',
    page: 'page.content',
    product: 'product.description',
    collection: 'collection.description',
    result: 'result.content',
    blog: 'blog.title',
};

const IMAGE: Record<string, string> = {
    article: 'article.image',
    product: 'product.featured_image',
    collection: 'collection.image',
    result: 'result.featured_image',
    line: 'line.image',
};

/** Liquid output of a value: `{{ x | escape }}`. */
const out = (expression: string): string => `{{ ${expression} | escape }}`;

function needSubject(ctx: SlotContext, map: Record<string, string>, what: string): string {
    const name = subject(ctx);
    const found = name ? map[name] : undefined;

    if (!found) {
        return ctx.fail(
            `"${ctx.slot.name}" has no ${what} on a "${ctx.route.name}" template `
            + `(scope "${ctx.scope}").`,
        );
    }

    return found;
}

/** `<a href="...">inner</a>`, for `link:true`. */
const anchor = (href: string, inner: string): string => `<a href="{{ ${href} }}">${inner}</a>`;

export const title = define(
    { args: { link: flag } },
    (ctx) => {
        const name = subject(ctx);
        const value = out(name ? titleExpression(name) : 'page_title');

        return wrapElement(ctx, ctx.bool('link') && name ? anchor(urlExpression(name), value) : value);
    },
);

export const permalink = define({}, (ctx) => {
    const name = subject(ctx);
    const href = name ? urlExpression(name) : 'request.path';
    const label = ctx.ownText();

    // Wraps a title / image / any content: it becomes the link.
    const hasChildren = ctx.find('title').length + ctx.find('image').length > 0
        || ctx.el.childNodes.some((node) => 'tagName' in node);

    return wrapElement(
        ctx,
        hasChildren ? ctx.children() : label || 'Read more',
        { omit: ['href'], extra: ` href="{{ ${href} }}"`, tag: 'a' },
    );
});

export const image = define(
    { args: { width: number, lazy: flag } },
    (ctx) => {
        const source = needSubject(ctx, IMAGE, 'image');
        const width = ctx.num('width', 1200);
        const loading = ctx.has('lazy') && !ctx.bool('lazy') ? 'eager' : 'lazy';
        const classes = ctx.classes.length > 0 ? `, class: '${liquidString(ctx.classes.join(' '))}'` : '';
        const id = ctx.id ? `, id: '${liquidString(ctx.id)}'` : '';

        const tag = `{{ ${source} | image_url: width: ${width} | image_tag: loading: '${loading}'${classes}${id} }}`;

        // `<img data-slot="image">`: the tag is the image; anything else wraps it.
        const inner = ctx.tag === 'img' ? tag : wrapElement(ctx, tag);

        return `${tagLiquid(`if ${source}`)}\n${inner}\n${tagLiquid('endif')}`;
    },
);

export const excerpt = define(
    { args: { length: number, more: text() } },
    (ctx) => {
        const name = subject(ctx);
        const source = name === 'article'
            ? 'article.excerpt_or_content'
            : needSubject(ctx, BODY, 'text');

        const words = ctx.num('length', 30);
        const more = liquidString(ctx.str('more', '…')!);

        return wrapElement(
            ctx,
            `{{ ${source} | strip_html | truncatewords: ${words}, '${more}' }}`,
        );
    },
);

export const content = define({}, (ctx) => wrapElement(
    ctx,
    `{{ ${needSubject(ctx, BODY, 'content')} }}`,
));

export const date = define(
    { args: { format: text(Object.keys(DATE_FORMATS)) } },
    (ctx) => {
        const name = subject(ctx);

        if (name !== 'article' && name !== 'result' && name !== 'order') {
            return ctx.fail(`"date" needs an article or an order, not a "${ctx.route.name}" template.`);
        }

        const field = name === 'order' ? 'order.created_at' : `${name}.published_at`;
        const format = DATE_FORMATS[ctx.str('format', 'long')!];

        return wrapElement(
            ctx,
            `{{ ${field} | date: '${format}' }}`,
            {
                tag: 'time',
                extra: ` datetime="{{ ${field} | date: '%Y-%m-%d' }}"`,
            },
        );
    },
);

export const author = define({}, (ctx) => {
    if (subject(ctx) !== 'article') {
        return ctx.fail('"author" is the author of an article.');
    }

    return wrapElement(ctx, out('article.author'));
});

export const terms = define(
    { args: { separator: text() } },
    (ctx) => {
        if (subject(ctx) !== 'article') {
            return ctx.fail('"terms" lists the tags of an article.');
        }

        const separator = (ctx.str('separator', ', ') ?? ', ').replace(/'/g, '');

        const links = [
            tagLiquid('for tag in article.tags'),
            `<a href="{{ article.blog.url }}/tagged/{{ tag | handleize }}">{{ tag | escape }}</a>`
            + `${tagLiquid('unless forloop.last')}${separator}${tagLiquid('endunless')}`,
            tagLiquid('endfor'),
        ].join('');

        return `${tagLiquid('if article.tags.size > 0')}\n${wrapElement(ctx, links)}\n${tagLiquid('endif')}`;
    },
);
