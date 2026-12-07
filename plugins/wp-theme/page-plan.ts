import {
    hasSlots,
    matchRoute,
    type RouteMatch,
    type RouteTable,
} from '../../core/engines/semantic-html/index.ts';

/**
 * How one `pages/<name>/` folder becomes part of the theme.
 *
 *   customizer  The page is a normal WordPress page (as before): its HTML is
 *               kept in data/pages/, edited in the Customizer, and a template
 *               "page-<slug>" shows it.
 *   template    The page IS a WordPress template or template part. Its HTML is
 *               compiled by the Semantic HTML engine (data-slot -> blocks).
 */
export interface PagePlan {
    name: string;
    mode: 'customizer' | 'template';
    route: RouteMatch;

    /** Slug of the WordPress page (customizer mode). */
    wpSlug: string;

    /** The folder matched a key of the route table (map file or default). */
    matched: boolean;
}

/** Templates that show one particular page: they stay editable pages. */
const PAGE_TEMPLATE = /^(page-.+|front-page)$/;

/**
 * Decide the plan of a page.
 *
 *   1. The folder name is matched against the route table (the default
 *      table of the target, plus the Site's map file).
 *   2. No match: the old rule, folder "terms" -> templates/page-terms.html.
 *   3. A page that stays a "particular page" (page-<slug>, front-page) and has
 *      no data-slot keeps the Customizer flow. Everything else (single,
 *      archive, 404, parts, ...) and any page with slots goes through the
 *      engine: slots can not be edited in the Customizer, they are dynamic.
 */
export function planPage(
    name: string,
    html: string,
    table: RouteTable,
    options: { enabled: boolean; slotAttribute: string },
): PagePlan {
    const matched = options.enabled ? matchRoute(name, table) : null;

    const route: RouteMatch = matched ?? {
        key: '(default rule)',
        slug: name,
        template: name === 'index'
            ? 'templates/front-page.html'
            : `templates/page-${name}.html`,
        kind: 'template',
        name: name === 'index' ? 'front-page' : `page-${name}`,
        front: name === 'index',
    };

    const particular = route.kind === 'template' && PAGE_TEMPLATE.test(route.name);
    const slotted = options.enabled && hasSlots(html, options.slotAttribute);

    return {
        name,
        route,
        matched: matched !== null,
        mode: particular && !slotted ? 'customizer' : 'template',
        wpSlug: matched?.slug || name,
    };
}
