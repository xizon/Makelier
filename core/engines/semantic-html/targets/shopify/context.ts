/**
 * What a slot talks about: the Liquid object of the page (`product`,
 * `article`, ...) or of the repeated item of a loop. Decides what `title`,
 * `image` or `content` print.
 */

import type { RouteMatch, SlotContext } from '../../../../utils/types.ts';

/** Template family of a route: `page.about` → `page`, `customers/order` stays. */
export function family(route: RouteMatch): string {
    return route.name.split('.')[0];
}

/** The Liquid object each template family has on its page. */
const PAGE_OBJECTS: Record<string, string> = {
    product: 'product',
    collection: 'collection',
    article: 'article',
    blog: 'blog',
    page: 'page',
    'customers/order': 'order',
    'customers/account': 'customer',
};

/** Scopes opened by loops: the Liquid variable of the repeated item. */
const ITEM_SCOPES = ['article', 'product', 'collection', 'result', 'line', 'order'];

/** The Liquid object the slot reads from, or null (index, search, cart, ...). */
export function subject(ctx: SlotContext): string | null {
    if (ITEM_SCOPES.includes(ctx.scope)) {
        return ctx.scope;
    }

    return PAGE_OBJECTS[family(ctx.route)] ?? null;
}

/** Name of an object: a cart line is named after its product, an order by its number. */
export function titleExpression(name: string): string {
    switch (name) {
        case 'line':
            return 'line.product.title';
        case 'order':
            return 'order.name';
        case 'customer':
            return 'customer.name';
        default:
            return `${name}.title`;
    }
}

/** Address of an object. */
export function urlExpression(name: string): string {
    switch (name) {
        case 'order':
            return 'order.customer_url';
        default:
            return `${name}.url`;
    }
}

export interface LoopSource {
    /** Liquid collection: `blog.articles`. */
    expression: string;

    /** Variable of one item: `article`. */
    item: string;

    /** Scope given to the compiled children of the item. */
    scope: string;

    /** True when `{% paginate %}` applies (the main collection of the page). */
    paginated: boolean;

    /** Not paginated, and cut with `limit: per`. Cart lines and order lines are shown whole. */
    limited: boolean;
}

/** Shopify allows at most 50 items per page for most paginated lists. */
export const MAX_PER_PAGE = 50;

const handleOf = (value: string): string => value.replace(/[^a-z0-9_-]/gi, '');

/**
 * The collection a loop slot walks, by slot and template:
 *
 *   posts        blog.articles (blog)  search.results (search)  blogs['x'].articles (blog:x)
 *   products     collection.products (collection)  collections['x'].products (collection:x)
 *   collections  collections (list-collections)
 *   cart-items   cart.items (cart)
 *   orders       customer.orders (customers/account)
 *   order-items  order.line_items (customers/order)
 */
export function loopSource(ctx: SlotContext): LoopSource {
    const name = family(ctx.route);
    const slot = ctx.slot.name;
    const fixed = (expression: string, item: string, scope: string, paginated: boolean, limited = false): LoopSource => (
        { expression, item, scope, paginated, limited }
    );

    switch (slot) {
        case 'posts': {
            const handle = ctx.str('blog');

            if (handle) {
                return fixed(`blogs['${handleOf(handle)}'].articles`, 'article', 'article', false, true);
            }

            if (name === 'blog') {
                return fixed('blog.articles', 'article', 'article', true);
            }

            if (name === 'search') {
                return fixed('search.results', 'result', 'result', true);
            }

            return ctx.fail(
                `"posts" on a "${ctx.route.name}" template needs blog:<handle>, `
                + 'e.g. posts blog:news per:3. (On blog and search templates it lists '
                + 'the articles / results of the page.)',
            );
        }

        case 'products': {
            const handle = ctx.str('collection');

            if (handle) {
                return fixed(`collections['${handleOf(handle)}'].products`, 'product', 'product', false, true);
            }

            if (name === 'collection') {
                return fixed('collection.products', 'product', 'product', true);
            }

            return ctx.fail(
                `"products" on a "${ctx.route.name}" template needs collection:<handle>, `
                + 'e.g. products collection:frontpage per:4. (On a collection template it '
                + 'lists the products of the page.)',
            );
        }

        case 'collections':
            if (name === 'list-collections') {
                return fixed('collections', 'collection', 'collection', true);
            }

            return ctx.fail('"collections" is the list of the "list-collections" template.');

        case 'cart-items':
            if (name === 'cart') {
                return fixed('cart.items', 'line', 'line', false);
            }

            return ctx.fail('"cart-items" belongs on the "cart" template.');

        case 'orders':
            if (name === 'customers/account') {
                return fixed('customer.orders', 'order', 'order', true);
            }

            return ctx.fail('"orders" belongs on the "customers-account" template.');

        case 'order-items':
            if (name === 'customers/order') {
                return fixed('order.line_items', 'line', 'line', false);
            }

            return ctx.fail('"order-items" belongs on the "customers-order" template.');

        default:
            return ctx.fail(`"${slot}" is not a loop.`);
    }
}
