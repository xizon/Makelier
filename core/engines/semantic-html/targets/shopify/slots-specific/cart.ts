/**
 * The cart page: the form, its totals, the note, the buttons, and what a
 * line shows besides `title`, `image`, `price`, `quantity` (product.ts).
 * The lines themselves are the "cart-items" loop.
 */

import { subject } from '../context.ts';

import {
    define,
    tagLiquid,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

function needLine(ctx: SlotContext): void {
    if (subject(ctx) !== 'line') {
        ctx.fail(`"${ctx.slot.name}" belongs inside the repeated item of "cart-items" or "order-items".`);
    }
}

/**
 * The cart form: it holds the lines, the note and the buttons. Shown only when
 * the cart has items (show a message for an empty cart with "no-results").
 */
export const cartForm = define({}, (ctx) => {
    if (ctx.route.name !== 'cart') {
        ctx.fail('"cart-form" belongs on the "cart" template.');
    }

    return [
        tagLiquid('if cart.item_count > 0'),
        wrapElement(ctx, ctx.children(), {
            tag: 'form',
            omit: ['action', 'method'],
            extra: ' action="{{ routes.cart_url }}" method="post" novalidate',
        }),
        tagLiquid('endif'),
    ].join('\n');
});

export const cartTotal = define({}, (ctx) => wrapElement(ctx, '{{ cart.total_price | money }}'));

export const cartNote = define({}, (ctx) => wrapElement(ctx, '{{ cart.note | escape }}', {
    tag: 'textarea',
    omit: ['name'],
    extra: ' name="note"',
}));

export const updateCart = define({}, (ctx) => wrapElement(ctx, ctx.ownText() || 'Update cart', {
    tag: 'button',
    omit: ['type', 'name'],
    extra: ' type="submit" name="update"',
}));

export const checkoutButton = define({}, (ctx) => wrapElement(ctx, ctx.ownText() || 'Check out', {
    tag: 'button',
    omit: ['type', 'name'],
    extra: ' type="submit" name="checkout"',
}));

/** Takes the line out of the cart. */
export const remove = define({}, (ctx) => {
    needLine(ctx);

    return wrapElement(ctx, ctx.ownText() || 'Remove', {
        tag: 'a',
        omit: ['href'],
        extra: ' href="{{ line.url_to_remove }}"',
    });
});

/** Price of the whole line (price × quantity). */
export const lineTotal = define({}, (ctx) => {
    needLine(ctx);

    return wrapElement(ctx, '{{ line.final_line_price | money }}');
});

/** "Large / Blue"; nothing for a product without options. */
export const variantTitle = define({}, (ctx) => {
    needLine(ctx);

    return [
        tagLiquid('unless line.product.has_only_default_variant'),
        wrapElement(ctx, '{{ line.variant.title | escape }}'),
        tagLiquid('endunless'),
    ].join('\n');
});
