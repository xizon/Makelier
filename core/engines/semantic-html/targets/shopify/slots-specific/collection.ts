/**
 * Collection and search results: filters, sorting, product count.
 */

import { family } from '../context.ts';

import {
    define,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

interface Listing {
    /** Liquid object: `collection` or `search`. */
    object: string;
    action: string;

    /** Hidden field that keeps the search words. */
    keep: string;
}

function listing(ctx: SlotContext): Listing {
    switch (family(ctx.route)) {
        case 'collection':
            return { object: 'collection', action: '{{ collection.url }}', keep: '' };
        case 'search':
            return {
                object: 'search',
                action: '{{ routes.search_url }}',
                keep: '<input type="hidden" name="q" value="{{ search.terms | escape }}">',
            };
        default:
            return ctx.fail(`"${ctx.slot.name}" belongs on a "collection" or "search" template.`);
    }
}

/** Storefront filters (set up in the Search & Discovery app), as a form of checkboxes. */
export const filters = define(
    { args: { apply: text(undefined, '^[^\\s]+$') } },
    (ctx) => {
        const { object, action, keep } = listing(ctx);
        const apply = ctx.str('apply', 'Apply')!.replace(/-/g, ' ');

        const sort = object === 'collection'
            ? `${tagLiquid('if collection.sort_by')}<input type="hidden" name="sort_by" value="{{ collection.sort_by }}">${tagLiquid('endif')}`
            : '';

        const price = [
            '<label>From <input type="number" name="{{ filter.min_value.param_name }}" min="0" step="any"',
            ' placeholder="0" value="{% if filter.min_value.value %}{{ filter.min_value.value | money_without_currency | replace: \',\', \'.\' }}{% endif %}"></label> ',
            '<label>To <input type="number" name="{{ filter.max_value.param_name }}" min="0" step="any"',
            ' placeholder="{{ filter.range_max | money_without_currency | replace: \',\', \'.\' }}"',
            ' value="{% if filter.max_value.value %}{{ filter.max_value.value | money_without_currency | replace: \',\', \'.\' }}{% endif %}"></label>',
        ].join('');

        const values = [
            tagLiquid('for value in filter.values'),
            '<label><input type="checkbox" name="{{ value.param_name }}" value="{{ value.value }}"',
            '{% if value.active %} checked{% endif %}{% if value.count == 0 and value.active == false %} disabled{% endif %}>',
            ' {{ value.label | escape }} ({{ value.count }})</label>',
            tagLiquid('endfor'),
        ].join('');

        return [
            tagLiquid(`if ${object}.filters.size > 0`),
            wrapElement(ctx, [
                tagLiquid(`for filter in ${object}.filters`),
                '<fieldset><legend>{{ filter.label | escape }}</legend>',
                tagLiquid("if filter.type == 'price_range'"),
                price,
                tagLiquid('else'),
                values,
                tagLiquid('endif'),
                '</fieldset>',
                tagLiquid('endfor'),
                keep,
                sort,
                `<button type="submit">${apply}</button>`,
            ].join(''), { tag: 'form', omit: ['action', 'method'], extra: ` action="${action}" method="get"` }),
            tagLiquid('endif'),
        ].join('\n');
    },
);

/** A "sort by" select that reloads the page; the active filters are kept. */
export const sortBy = define({}, (ctx) => {
    const { object, action, keep } = listing(ctx);

    const active = [
        tagLiquid(`for filter in ${object}.filters`),
        tagLiquid("if filter.type == 'price_range'"),
        '{% if filter.min_value.value %}<input type="hidden" name="{{ filter.min_value.param_name }}" value="{{ filter.min_value.value }}">{% endif %}',
        '{% if filter.max_value.value %}<input type="hidden" name="{{ filter.max_value.param_name }}" value="{{ filter.max_value.value }}">{% endif %}',
        tagLiquid('else'),
        tagLiquid('for value in filter.active_values'),
        '<input type="hidden" name="{{ value.param_name }}" value="{{ value.value }}">',
        tagLiquid('endfor'),
        tagLiquid('endif'),
        tagLiquid('endfor'),
    ].join('');

    const select = [
        '<select name="sort_by" aria-label="Sort by" onchange="this.form.submit()">',
        tagLiquid(`for option in ${object}.sort_options`),
        `<option value="{{ option.value }}"{% if option.value == ${object}.sort_by %} selected{% endif %}>{{ option.name | escape }}</option>`,
        tagLiquid('endfor'),
        '</select>',
    ].join('');

    return wrapElement(ctx, `${keep}${active}${select}`, {
        tag: 'form',
        omit: ['action', 'method'],
        extra: ` action="${action}" method="get"`,
    });
});

/** How many products the collection has, or how many results the search found. */
export const productCount = define({}, (ctx) => wrapElement(
    ctx,
    listing(ctx).object === 'collection' ? '{{ collection.products_count }}' : '{{ search.results_count }}',
));
