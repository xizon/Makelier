import type {
    DocDynamicComponent,
    DocDynamicPage,
} from '../../utils/types.ts';

import { humanizeLabel } from '../../utils/helper.ts';

/** What the doc needs to know of a page of the exported theme (a template with its section). */
export interface ShopifyDocPage {
    slug: string;

    /** `templates/page.pricing.json` */
    template: string;

    /** `page.pricing`: the family is the part before the first dot. */
    routeName: string;

    title: string;

    /** Settings of the section in the theme editor (`type: header` / `paragraph` have no id). */
    settings: { type: string; id?: string; label?: string; default?: string; info?: string }[];
}

const LIMIT = 120;

const short = (value: string): string => (value.length > LIMIT ? `${value.slice(0, LIMIT).trimEnd()}...` : value);

/** Where to open the template while developing: pages need `?view=<suffix>`. */
export function previewUrl(page: Pick<ShopifyDocPage, 'routeName'>, port = 9292): string | null {
    const [family, ...rest] = page.routeName.split('.');
    const suffix = rest.join('.');

    if (!suffix) {
        return null;
    }

    const base = `http://127.0.0.1:${port}`;

    switch (family) {
        case 'page':
            return `${base}/pages/${suffix}?view=${suffix}`;
        case 'product':
            return `${base}/products/<product-handle>?view=${suffix}`;
        case 'collection':
            return `${base}/collections/<collection-handle>?view=${suffix}`;
        case 'blog':
            return `${base}/blogs/<blog-handle>?view=${suffix}`;
        case 'article':
            return `${base}/blogs/<blog-handle>/<article-handle>?view=${suffix}`;
        default:
            return null;
    }
}

function describeSetting(setting: ShopifyDocPage['settings'][number]): string {
    const parts = [`Type: ${setting.type}.`];

    if (setting.default) {
        parts.push(`Default: ${short(setting.default)}`);
    }

    if (setting.info) {
        parts.push(setting.info);
    }

    return parts.join(' ');
}

/** The pages of the theme as sections of the doc: where to preview each one, and what the theme editor changes. */
export function generateShopifyDocPages(pages: ShopifyDocPage[]): DocDynamicPage[] {
    return pages.map((page) => {
        const url = previewUrl(page);

        const overview: DocDynamicComponent = {
            id: 'template',
            title: 'Template',
            description: [
                `File: ${page.template}.`,
                url ? `Preview: ${url}` : '',
            ].filter(Boolean).join(' '),
        };

        const settings = page.settings
            .filter((setting) => setting.id)
            .map((setting): DocDynamicComponent => ({
                id: `setting-${setting.id}`,
                title: setting.label || humanizeLabel(setting.id!),
                description: describeSetting(setting),
            }));

        return { id: page.slug, title: page.title, components: [overview, ...settings] };
    });
}
