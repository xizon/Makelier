/**
 * Slots that only make sense in a store: the cart and the customer account.
 * WordPress has no counterpart, so they are not part of the shared vocabulary.
 */

import {
    define,
    flag,
    formParams,
    number,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

/** Number of items in the cart. Updated by the theme's script through `data-cart-count`. */
export const cartCount = define(
    { args: { hideEmpty: flag } },
    (ctx) => {
        const element = wrapElement(ctx, '{{ cart.item_count }}', { extra: ' data-cart-count' });

        return ctx.bool('hideEmpty')
            ? `${tagLiquid('if cart.item_count > 0')}\n${element}\n${tagLiquid('endif')}`
            : element;
    },
);

/** A link to the cart page. */
export const cartLink = define({}, (ctx) => wrapElement(
    ctx,
    ctx.children(),
    { tag: 'a', omit: ['href'], extra: ' href="{{ routes.cart_url }}"' },
));

/** "Log in" for visitors, "Account" for customers. */
export const accountLink = define(
    { args: { account: text(undefined, '^[^\\s]+$') } },
    (ctx) => {
        const login = ctx.ownText() || 'Log in';
        const account = ctx.str('account', 'Account')!.replace(/-/g, ' ');

        const link = (href: string, label: string): string => wrapElement(
            ctx,
            label,
            { tag: 'a', omit: ['href'], extra: ` href="{{ ${href} }}"` },
        );

        return [
            tagLiquid('if customer'),
            link('routes.account_url', account),
            tagLiquid('else'),
            link('routes.account_login_url', login),
            tagLiquid('endif'),
        ].join('\n');
    },
);

/**
 * Where the suggestions of the search go. Put it inside the search form;
 * a small script (added to the theme by the exporter) fills it with
 * products from Shopify's predictive search as the visitor types.
 */
export const searchSuggest = define(
    { args: { limit: number } },
    (ctx) => {
        ctx.report('usesPredictiveSearch', true);

        return wrapElement(ctx, '', {
            extra: ` data-mkl-suggest data-limit="${ctx.num('limit', 5)}" data-url="{{ routes.predictive_search_url }}" hidden`,
        });
    },
);

/**
 * Country and language selectors, as Shopify's localization form. Shown only
 * when the store sells in more than one country or language.
 */
export const localization = define(
    { args: { type: text(['country', 'language', 'both']) } },
    (ctx) => {
        const type = ctx.str('type', 'both')!;
        const country = type !== 'language';
        const language = type !== 'country';

        const countries = [
            '<select name="country_code" aria-label="Country" onchange="this.form.submit()">',
            tagLiquid('for country in localization.available_countries'),
            '<option value="{{ country.iso_code }}"{% if country.iso_code == localization.country.iso_code %} selected{% endif %}>'
            + '{{ country.name | escape }} ({{ country.currency.iso_code }} {{ country.currency.symbol }})</option>',
            tagLiquid('endfor'),
            '</select>',
        ].join('');

        const languages = [
            '<select name="language_code" aria-label="Language" onchange="this.form.submit()">',
            tagLiquid('for language in localization.available_languages'),
            '<option value="{{ language.iso_code }}"{% if language.iso_code == localization.language.iso_code %} selected{% endif %}>'
            + '{{ language.endonym_name | capitalize }}</option>',
            tagLiquid('endfor'),
            '</select>',
        ].join('');

        const condition = [
            country ? 'localization.available_countries.size > 1' : '',
            language ? 'localization.available_languages.size > 1' : '',
        ].filter(Boolean).join(' or ');

        return [
            tagLiquid(`if ${condition}`),
            tagLiquid("assign localization_form_id = 'mkl-localization-' | append: section.id"),
            tagLiquid(`form 'localization', id: localization_form_id${formParams(ctx)}`),
            country ? countries : '',
            language ? languages : '',
            tagLiquid('endform'),
            tagLiquid('endif'),
        ].filter(Boolean).join('\n');
    },
);

/** The message the owner wrote for the password page of a store that is not open yet. */
export const passwordMessage = define({}, (ctx) => wrapElement(ctx, '{{ shop.password_message }}'));

/** Addresses of the store (they carry the language prefix of a multi-language store). */
const STORE_LINKS: Record<string, { href: string; label: string }> = {
    home: { href: 'routes.root_url', label: 'Home' },
    products: { href: 'routes.all_products_collection_url', label: 'All products' },
    collections: { href: 'routes.collections_url', label: 'Collections' },
    cart: { href: 'routes.cart_url', label: 'Cart' },
    search: { href: 'routes.search_url', label: 'Search' },
};

/** A link to a page every store has; the text you write inside is the label. */
export const storeLink = define(
    { args: { type: text(Object.keys(STORE_LINKS)) } },
    (ctx) => {
        const link = STORE_LINKS[ctx.str('type', 'home')!];

        return wrapElement(ctx, ctx.ownText() || link.label, {
            tag: 'a',
            omit: ['href'],
            extra: ` href="{{ ${link.href} }}"`,
        });
    },
);
