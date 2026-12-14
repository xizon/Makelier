/**
 * Product slots: price, variants, the add-to-cart form, gallery.
 *
 * They read the product of a "product" template, or the repeated item of a
 * "products" loop (scope "product"). `price`, `compare-price` and
 * `quantity` also work on a cart line (scope "line").
 */

import { subject } from '../context.ts';

import {
    classValue,
    define,
    firstDescendant,
    flag,
    formParams,
    inputElement,
    liquidString,
    number,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

const VARIANT = 'product.selected_or_first_available_variant';

function needProduct(ctx: SlotContext): void {
    if (subject(ctx) !== 'product') {
        ctx.fail(
            `"${ctx.slot.name}" needs a product: use it on a "product" template, `
            + 'or inside the repeated item of "products".',
        );
    }
}

/** The product template shows one product; a loop shows many. */
const onProductPage = (ctx: SlotContext): boolean => ctx.scope === 'page';

/** "sold-out" → "sold out" (slot arguments cannot hold spaces). */
const words = (value: string): string => value.replace(/-/g, ' ');

export const price = define({ args: { from: flag } }, (ctx) => {
    if (subject(ctx) === 'line') {
        return wrapElement(ctx, '{{ line.final_price | money }}');
    }

    needProduct(ctx);

    if (onProductPage(ctx)) {
        return wrapElement(ctx, `{{ ${VARIANT}.price | money }}`, { extra: ' data-mkl-price' });
    }

    const prefix = ctx.bool('from') ? `${tagLiquid('if product.price_varies')}From ${tagLiquid('endif')}` : '';

    return wrapElement(ctx, `${prefix}{{ product.price | money }}`);
});

export const comparePrice = define({}, (ctx) => {
    if (subject(ctx) === 'line') {
        return [
            tagLiquid('if line.original_price != line.final_price'),
            wrapElement(ctx, '{{ line.original_price | money }}'),
            tagLiquid('endif'),
        ].join('\n');
    }

    needProduct(ctx);

    if (onProductPage(ctx)) {
        const sale = `${VARIANT}.compare_at_price > ${VARIANT}.price`;

        // Always there (hidden when not on sale), so the variant script can show it.
        return wrapElement(
            ctx,
            `{{ ${VARIANT}.compare_at_price | money }}`,
            { extra: ` data-mkl-compare{% unless ${sale} %} hidden style="display:none"{% endunless %}` },
        );
    }

    return [
        tagLiquid('if product.compare_at_price > product.price'),
        wrapElement(ctx, '{{ product.compare_at_price | money }}'),
        tagLiquid('endif'),
    ].join('\n');
});

export const badge = define(
    { args: { type: text(['sale', 'sold-out']) } },
    (ctx) => {
        needProduct(ctx);

        const sold = ctx.str('type', 'sale') === 'sold-out';
        const label = ctx.ownText() || (sold ? 'Sold out' : 'Sale');
        const page = onProductPage(ctx);
        const compare = page ? `${VARIANT}.compare_at_price > ${VARIANT}.price` : 'product.compare_at_price > product.price';
        const unavailable = page ? `${VARIANT}.available` : 'product.available';

        return [
            tagLiquid(sold ? `unless ${unavailable}` : `if ${compare}`),
            wrapElement(ctx, label),
            tagLiquid(sold ? 'endunless' : 'endif'),
        ].join('\n');
    },
);

export const vendor = define({}, (ctx) => {
    needProduct(ctx);

    return wrapElement(ctx, '{{ product.vendor | escape }}');
});

export const sku = define({}, (ctx) => {
    needProduct(ctx);

    return wrapElement(ctx, `{{ ${VARIANT}.sku | escape }}`, { extra: ' data-mkl-sku' });
});

export const availability = define(
    { args: { in: text(undefined, '^[^\\s]+$'), out: text(undefined, '^[^\\s]+$') } },
    (ctx) => {
        needProduct(ctx);

        const inStock = words(ctx.str('in', 'In-stock')!);
        const outOfStock = words(ctx.str('out', 'Sold-out')!);

        return wrapElement(
            ctx,
            `{% if ${VARIANT}.available %}${inStock}{% else %}${outOfStock}{% endif %}`,
            { extra: ` data-mkl-availability data-in="${inStock}" data-out="${outOfStock}"` },
        );
    },
);

/** Every image of the product, with the classes of the first <img> you wrote. */
export const gallery = define({ args: { width: number } }, (ctx) => {
    needProduct(ctx);

    const classes = classValue(firstDescendant(ctx, 'img'));
    const attribute = classes ? `, class: '${liquidString(classes)}'` : '';

    return wrapElement(ctx, [
        tagLiquid('for image in product.images'),
        `{{ image | image_url: width: ${ctx.num('width', 1000)} | image_tag: loading: 'lazy'${attribute} }}`,
        tagLiquid('endfor'),
    ].join(''));
});

/**
 * The add-to-cart form. The slot element becomes `<form action="/cart/add">`
 * (Shopify's `{% form 'product' %}`); put variant-picker, quantity,
 * add-to-cart and buy-buttons inside.
 */
export const productForm = define({}, (ctx) => {
    needProduct(ctx);

    // Without a picker the form still has to say which variant to add.
    const hidden = ctx.find('variant-picker').length === 0
        ? `<input type="hidden" name="id" value="{{ ${VARIANT}.id }}">`
        : '';

    return [
        tagLiquid(`form 'product', product${formParams(ctx)}`),
        ctx.children(),
        hidden,
        tagLiquid('endform'),
    ].join('\n');
});

/**
 * A `<select name="id">` with every variant, and the data the variant script
 * needs to update price, availability and the address when it changes.
 */
export const variantPicker = define({ args: { price: flag } }, (ctx) => {
    needProduct(ctx);

    ctx.report('usesVariants', true);

    const label = ctx.bool('price') ? ' – {{ variant.price | money }}' : '';

    const options = [
        tagLiquid('for variant in product.variants'),
        `<option value="{{ variant.id }}"{% if variant.id == ${VARIANT}.id %} selected{% endif %}`
        + `{% unless variant.available %} disabled{% endunless %}>{{ variant.title | escape }}${label}</option>`,
        tagLiquid('endfor'),
    ].join('');

    const data = [
        '<script type="application/json" data-mkl-variants>[',
        tagLiquid('for variant in product.variants'),
        '{"id":{{ variant.id }},"available":{{ variant.available }},'
        + '"price":{{ variant.price | money | json }},'
        + '"compare":{{ variant.compare_at_price | money | json }},'
        + '"sale":{% if variant.compare_at_price > variant.price %}true{% else %}false{% endif %},'
        + '"sku":{{ variant.sku | json }}}',
        tagLiquid('unless forloop.last'),
        ',',
        tagLiquid('endunless'),
        tagLiquid('endfor'),
        ']</script>',
    ].join('');

    return [
        tagLiquid('unless product.has_only_default_variant'),
        wrapElement(ctx, options, { tag: 'select', omit: ['name'], extra: ' name="id" data-mkl-variant-select' }),
        data,
        tagLiquid('else'),
        `<input type="hidden" name="id" value="{{ ${VARIANT}.id }}">`,
        tagLiquid('endunless'),
    ].join('\n');
});

/** Quantity of the product to add, or of a cart line to change. */
export const quantity = define({}, (ctx) => {
    if (subject(ctx) === 'line') {
        // The cart form sends every line's quantity; an order page only shows it.
        return ctx.route.name === 'cart'
            ? inputElement(
                ctx,
                ' type="number" name="updates[]" value="{{ line.quantity }}" min="0" aria-label="Quantity"',
                ['type', 'name', 'value', 'min'],
            )
            : wrapElement(ctx, '{{ line.quantity }}');
    }

    needProduct(ctx);

    return inputElement(
        ctx,
        ' type="number" name="quantity" value="1" min="1" aria-label="Quantity"',
        ['type', 'name', 'value', 'min'],
    );
});

/** The add-to-cart button; disabled and relabeled when the variant is sold out. */
export const addToCart = define(
    { args: { soldout: text(undefined, '^[^\\s]+$') } },
    (ctx) => {
        needProduct(ctx);

        const label = ctx.ownText() || 'Add to cart';
        const soldOut = words(ctx.str('soldout', 'Sold-out')!);

        return wrapElement(
            ctx,
            `{% if ${VARIANT}.available %}${label}{% else %}${soldOut}{% endif %}`,
            {
                tag: 'button',
                omit: ['type', 'name'],
                extra: ` type="submit" name="add" data-mkl-add data-label="${label}" data-soldout="${soldOut}"`
                    + `{% unless ${VARIANT}.available %} disabled{% endunless %}`,
            },
        );
    },
);

/** Dynamic checkout buttons (Shop Pay, Apple Pay, ...); only inside `product-form`. */
export const buyButtons = define({}, (ctx) => {
    needProduct(ctx);

    return wrapElement(ctx, '{{ form | payment_button }}');
});
