import {
    matchRoute,
    type RouteMatch,
    type RouteTable,
    SlotError,
} from '../../core/engines/semantic-html/index.ts';

export interface ShopifyPagePlan {
    /** The `pages/` folder. */
    name: string;

    route: RouteMatch;

    /** The folder matched a key of the route table (map file or default). */
    matched: boolean;
}

/** Characters Shopify accepts in the suffix of an alternate template. */
const SUFFIX = /^[a-z0-9_-]+$/i;

/**
 * Decide where a page goes.
 *
 *   1. The folder name is matched against the route table (the target's
 *      default table plus the Site's map file).
 *   2. No match: the page becomes an alternate page template,
 *      `pages/about` → templates/page.about.json (assigned to a page in the
 *      admin: Pages → Theme template → "about").
 */
export function planShopifyPage(
    name: string,
    table: RouteTable,
    enabled = true,
): ShopifyPagePlan {
    const matched = enabled ? matchRoute(name, table) : null;

    if (matched) {
        return { name, route: matched, matched: true };
    }

    if (!SUFFIX.test(name)) {
        throw new SlotError(
            `pages/${name}: Shopify template names may only contain letters, digits, "-" and "_". `
            + 'Rename the folder, or route it in shopify-theme-map.config.json.',
        );
    }

    return {
        name,
        matched: false,
        route: {
            key: '(default rule)',
            slug: name,
            template: `templates/page.${name}.json`,
            kind: 'template',
            name: `page.${name}`,
            front: false,
        },
    };
}

/** `page.about` → { family: "page", suffix: "about" }. */
export function templateParts(routeName: string): { family: string; suffix: string } {
    const [family, ...rest] = routeName.split('.');

    return { family, suffix: rest.join('.') };
}
