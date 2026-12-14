/**
 * Customer account pages (classic customer accounts): login, register,
 * password reset, the account with its orders, one order.
 *
 * Stores that use Shopify's "new customer accounts" show Shopify's own pages
 * instead; these templates apply to the classic accounts.
 */

import { family, subject } from '../context.ts';

import {
    define,
    formParams,
    inputElement,
    tagLiquid,
    text,
    wrapElement,
} from '../liquid.ts';

import type { SlotContext } from '../../../../../utils/types.ts';

/** Slot argument → the name of Shopify's form (`{% form 'customer_login' %}`). */
const FORMS: Record<string, string> = {
    login: 'customer_login',
    register: 'create_customer',
    recover: 'recover_customer_password',
    reset: 'reset_customer_password',
    activate: 'activate_customer_password',
    guest: 'guest_login',
    storefront: 'storefront_password',
};

/** A form of the customer account; the slot element becomes the `<form>`. */
export const customerForm = define(
    { args: { type: text(Object.keys(FORMS)) } },
    (ctx) => {
        const type = ctx.str('type');

        if (!type) {
            return ctx.fail(`"customer-form" needs a type: ${Object.keys(FORMS).join(', ')}.`);
        }

        return [
            tagLiquid(`form '${FORMS[type]}'${formParams(ctx)}`),
            ctx.children(),
            tagLiquid('endform'),
        ].join('\n');
    },
);

/** Input name, type and where its value comes back from after an error. */
const FIELDS: Record<string, { name: string; type: string; value?: string; autocomplete: string }> = {
    'email': { name: 'customer[email]', type: 'email', value: 'form.email', autocomplete: 'email' },
    'password': { name: 'customer[password]', type: 'password', autocomplete: 'current-password' },
    'new-password': { name: 'customer[password]', type: 'password', autocomplete: 'new-password' },
    'password-confirmation': { name: 'customer[password_confirmation]', type: 'password', autocomplete: 'new-password' },
    'first-name': { name: 'customer[first_name]', type: 'text', value: 'form.first_name', autocomplete: 'given-name' },
    'last-name': { name: 'customer[last_name]', type: 'text', value: 'form.last_name', autocomplete: 'family-name' },
    'recover-email': { name: 'email', type: 'email', value: 'form.email', autocomplete: 'email' },
    'storefront-password': { name: 'password', type: 'password', autocomplete: 'current-password' },
};

/** An input of a customer form with the name Shopify expects. */
export const customerField = define(
    { args: { name: text(Object.keys(FIELDS)) } },
    (ctx) => {
        const key = ctx.str('name');

        if (!key) {
            return ctx.fail(`"customer-field" needs a name: ${Object.keys(FIELDS).join(', ')}.`);
        }

        const field = FIELDS[key];
        const value = field.value ? ` value="{{ ${field.value} | escape }}"` : '';

        return inputElement(
            ctx,
            ` type="${field.type}" name="${field.name}"${value} autocomplete="${field.autocomplete}"`,
            ['type', 'name', 'value', 'autocomplete'],
        );
    },
);

/** The errors Shopify found in the form that was just sent. */
export const formErrors = define({}, (ctx) => [
    tagLiquid('if form.errors'),
    wrapElement(ctx, '{{ form.errors | default_errors }}'),
    tagLiquid('endif'),
].join('\n'));

/** A message shown once the form was accepted (e.g. "we sent you an email"). */
export const formSuccess = define({}, (ctx) => [
    tagLiquid('if form.posted_successfully?'),
    wrapElement(ctx, ctx.children()),
    tagLiquid('endif'),
].join('\n'));

export const logoutLink = define({}, (ctx) => wrapElement(ctx, ctx.ownText() || 'Log out', {
    tag: 'a',
    omit: ['href'],
    extra: ' href="{{ routes.account_logout_url }}"',
}));

/** Email of the customer. */
export const customerEmail = define({}, (ctx) => {
    if (family(ctx.route) !== 'customers/account') {
        return ctx.fail('"customer-email" belongs on the "customers-account" template.');
    }

    return wrapElement(ctx, '{{ customer.email | escape }}');
});

function needOrder(ctx: SlotContext): void {
    if (subject(ctx) !== 'order') {
        ctx.fail(`"${ctx.slot.name}" needs an order: use it on "customers-order", or inside the item of "orders".`);
    }
}

const money = (field: string) => define({}, (ctx) => {
    needOrder(ctx);

    return wrapElement(ctx, `{{ order.${field} | money }}`);
});

export const orderTotal = money('total_price');
export const orderSubtotal = money('subtotal_price');
export const orderShipping = money('shipping_price');

/** "Paid · Fulfilled". */
export const orderStatus = define({}, (ctx) => {
    needOrder(ctx);

    return wrapElement(ctx, '{{ order.financial_status_label }} · {{ order.fulfillment_status_label }}');
});

/** The shipping or billing address, formatted for the customer's country. */
export const orderAddress = define(
    { args: { type: text(['shipping', 'billing']) } },
    (ctx) => {
        needOrder(ctx);

        const field = ctx.str('type', 'shipping') === 'billing' ? 'billing_address' : 'shipping_address';

        return [
            tagLiquid(`if order.${field}`),
            wrapElement(ctx, `{{ order.${field} | format_address }}`),
            tagLiquid('endif'),
        ].join('\n');
    },
);

/** Where each page of the account lives (it depends on the store's language and settings). */
const ACCOUNT_LINKS: Record<string, { href: string; label: string }> = {
    login: { href: 'routes.account_login_url', label: 'Log in' },
    register: { href: 'routes.account_register_url', label: 'Create account' },
    account: { href: 'routes.account_url', label: 'My account' },
    addresses: { href: 'routes.account_addresses_url', label: 'Addresses' },
};

/** A link to a page of the customer account; the text you write inside is the label. */
export const customerLink = define(
    { args: { type: text(Object.keys(ACCOUNT_LINKS)) } },
    (ctx) => {
        const link = ACCOUNT_LINKS[ctx.str('type', 'account')!];

        return wrapElement(ctx, ctx.ownText() || link.label, {
            tag: 'a',
            omit: ['href'],
            extra: ` href="{{ ${link.href} }}"`,
        });
    },
);
