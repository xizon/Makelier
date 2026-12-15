import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The default templates of a Shopify theme. A theme without them is not
 * usable (no home page, no cart, no login ...), but a Site only has the pages
 * its developer designed. Like the WordPress export, the missing ones are
 * added from `defaults/`: the markup is written with the same slots a Site
 * would use (see docs/en/slots-shopify.md, the examples are these files).
 */

export const DEFAULTS_CSS = 'mkl-defaults.css';

export interface DefaultPage {
    /** Name of the page folder, a key of routes.json: `product`, `customers-login`. */
    name: string;

    /** Plain Liquid (`<name>.liquid`) for what the slots cannot express. */
    liquid?: boolean;
}

/** In this order in the README of the theme. */
export const DEFAULT_PAGES: DefaultPage[] = [
    { name: 'parts-header' },
    { name: 'parts-footer' },
    { name: 'product' },
    { name: 'collection' },
    { name: 'list-collections' },
    { name: 'cart' },
    { name: 'page' },
    { name: 'blog' },
    { name: 'article' },
    { name: 'search' },
    { name: '404' },
    { name: 'password' },
    { name: 'customers-login' },
    { name: 'customers-register' },
    { name: 'customers-account' },
    { name: 'customers-order' },
    { name: 'customers-addresses', liquid: true },
    { name: 'customers-reset-password' },
    { name: 'customers-activate-account' },
];

/**
 * Needed for the theme to work at all, even with `"shopify": { "defaults": false }`.
 * (The home page is not a default page: it is always written, see `readHome`.)
 */
export const ESSENTIAL = ['page'];

const read = (file: string): string => fs.readFileSync(fileURLToPath(new URL(`./defaults/${file}`, import.meta.url)), 'utf8');

export const readDefaultPage = (page: DefaultPage): string => read(`${page.name}.${page.liquid ? 'liquid' : 'html'}`);
export const readDefaultsCss = (): string => read('defaults.css');

/** `templates/gift_card.liquid`: a whole page (it does not use the layout). */
export const readGiftCard = (): string => read('gift_card.liquid');

/**
 * `sections/main-index.liquid`: the home page of the store. Fixed: the pages of the Site never
 * become `templates/index.json`; they are page templates, previewed with `/pages/<slug>?view=<slug>`.
 * Includes its own `{% schema %}`.
 */
export const readHome = (): string => read('main-index.liquid');

/** `templates/index.json`: the home template, one section. */
export const HOME_TEMPLATE = {
    sections: { main: { type: 'main-index', settings: {} } },
    order: ['main'],
};
