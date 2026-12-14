/**
 * Loops: a list of articles / search results, its repeated item, its
 * pagination and the "nothing found" message.
 */

import { getAttr } from '../../../dom.ts';
import { family, loopSource, MAX_PER_PAGE } from '../context.ts';

import {
    attributesOf,
    define,
    number,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

const PAGINATION_TYPES = ['numbers', 'numeric', 'prev-next', 'both'];

/** `{% paginate ... by N %}` opening tag of the loop (shared with `wrapLoop`). */
export function paginateOpen(loop: SlotContext): string {
    const source = loopSource(loop);
    const per = loop.num('per', 10)!;

    if (per < 1 || per > MAX_PER_PAGE) {
        loop.fail(`"per" must be between 1 and ${MAX_PER_PAGE} on Shopify (got ${per}).`);
    }

    return tagLiquid(`paginate ${source.expression} by ${per}`);
}

/**
 * A loop slot: the element that repeats is marked with its own slot
 * (`post`, `product`, ...), Liquid repeats the first one.
 */
export function defineLoop(
    itemSlot: string,
    fallbackTags: string[],
    extra: Record<string, ReturnType<typeof text>> = {},
) {
    return define(
        {
            loop: true,
            args: {
                id: text(),
                per: number,
                page: text(['none', ...PAGINATION_TYPES]),
                ...extra,
            },
        },
        (ctx) => {
            const source = loopSource(ctx);
            const item = ctx.findItem(itemSlot, fallbackTags);

            if (!item) {
                return ctx.fail(
                    `A "${ctx.slot.name}" slot needs the element that repeats, `
                    + `e.g. <${fallbackTags[0]} data-slot="${itemSlot}">.`,
                );
            }

            if (ctx.wrappedByLoop && !source.paginated) {
                ctx.fail(
                    `"${ctx.slot.name}" here is a fixed list (not paginated), so a "pagination" slot `
                    + 'cannot go with it.',
                );
            }

            // Only the first item is a template; Liquid repeats it.
            ctx.find(itemSlot)
                .filter((other) => other !== item)
                .forEach((other) => ctx.consume(other));

            const limit = source.limited ? ` limit: ${ctx.num('per', 10)}` : '';

            ctx.override(item, () => [
                tagLiquid(`for ${source.item} in ${source.expression}${limit}`),
                `<${item.tagName}${attributesOf(ctx, item)}>`,
                ctx.childrenOf(item, source.scope),
                `</${item.tagName}>`,
                tagLiquid('endfor'),
            ].join('\n'));

            let body = ctx.children();

            const inline = ctx.str('page', 'none')!;

            if (inline !== 'none') {
                if (!source.paginated) {
                    ctx.warn(`"page:" is ignored: this "${ctx.slot.name}" is not paginated.`);
                } else if (ctx.paginations.length > 0) {
                    ctx.warn(`This page has a "pagination" slot, so "page:" on "${ctx.slot.name}" is ignored.`);
                } else {
                    body += `\n${paginationBlock('<nav aria-label="Pagination">', paginationLinks(inline), '</nav>')}`;
                }
            }

            const element = wrapElement(ctx, `\n${body}\n`);

            // A pagination outside of the loop: `wrapLoop` puts `paginate` around both.
            if (ctx.wrappedByLoop || !source.paginated) {
                return element;
            }

            return [paginateOpen(ctx), element, tagLiquid('endpaginate')].join('\n');
        },
    );
}

/** The repeated item itself is compiled by its loop, never alone. */
export const itemOf = (item: string, loop: string) => define({ scopes: [] }, (ctx) => ctx.fail(
    `"${item}" is the repeated item of a "${loop}" slot; it cannot stand on its own.`,
));

export const posts = defineLoop('post', ['article', 'li'], { blog: text() });
export const post = itemOf('post', 'posts');


/** Previous / numbers / next, with Shopify's `paginate` object. */
function paginationLinks(type: string): string {
    const normalized = type === 'numeric' ? 'numbers' : type;
    const parts: string[] = [];

    if (normalized !== 'numbers') {
        parts.push(
            tagLiquid('if paginate.previous')
            + '<a href="{{ paginate.previous.url }}" rel="prev">Previous</a>'
            + tagLiquid('endif'),
        );
    }

    if (normalized !== 'prev-next') {
        parts.push([
            tagLiquid('for part in paginate.parts'),
            tagLiquid('if part.is_link'),
            '<a href="{{ part.url }}">{{ part.title }}</a>',
            tagLiquid('elsif part.title == paginate.current_page'),
            '<span aria-current="page">{{ part.title }}</span>',
            tagLiquid('else'),
            '<span>{{ part.title }}</span>',
            tagLiquid('endif'),
            tagLiquid('endfor'),
        ].join(''));
    }

    if (normalized !== 'numbers') {
        parts.push(
            tagLiquid('if paginate.next')
            + '<a href="{{ paginate.next.url }}" rel="next">Next</a>'
            + tagLiquid('endif'),
        );
    }

    return parts.join('\n');
}

/** Only shown when there is more than one page. */
function paginationBlock(open: string, links: string, close: string): string {
    return [tagLiquid('if paginate.pages > 1'), open, links, close, tagLiquid('endif')].join('\n');
}

export const pagination = define(
    {
        bindsToLoop: true,
        args: {
            for: text(),
            type: text(PAGINATION_TYPES),
        },
    },
    (ctx) => {
        if (ctx.scope !== 'page') {
            return ctx.fail('Put "pagination" outside of the repeated item.');
        }

        // The element of the slot (tag, classes, id) is kept.
        const aria = getAttr(ctx.el, 'aria-label') ? '' : ' aria-label="Pagination"';

        return paginationBlock(
            `<${ctx.tag}${ctx.attributes()}${aria}>`,
            paginationLinks(ctx.str('type', 'both')!),
            `</${ctx.tag}>`,
        );
    },
);

/** The condition under which a template found nothing to show. */
function emptyCondition(ctx: SlotContext): string {
    switch (family(ctx.route)) {
        case 'search':
            return 'search.performed and search.results_count == 0';
        case 'collection':
            return 'collection.products_count == 0';
        case 'blog':
            return 'blog.articles_count == 0';
        case 'list-collections':
            return 'collections.size == 0';
        case 'cart':
            return 'cart.item_count == 0';
        case 'customers/account':
            return 'customer.orders.size == 0';
        default:
            return ctx.fail(`"no-results" has nothing to test on a "${ctx.route.name}" template.`);
    }
}

export const noResults = define({}, (ctx) => [
    tagLiquid(`if ${emptyCondition(ctx)}`),
    wrapElement(ctx, ctx.children()),
    tagLiquid('endif'),
].join('\n'));
