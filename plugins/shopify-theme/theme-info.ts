import type { SiteContext } from '../../core/utils/types.ts';
import { clean, safeSlug, toLabel } from '../../core/utils/helper.ts';

/** Shopify refuses a `theme_name` longer than this (and cuts nothing for you). */
export const MAX_THEME_NAME = 25;

/** "official" → "Official"; "my-store" → "My store". */
export const capitalizedSlug = (slug: string): string => {
    const words = slug.replace(/[-_]+/g, ' ').trim();

    return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * A name Shopify accepts: the title when it fits, else the slug with a capital
 * letter. Always cut to the limit, at a word end when there is one.
 */
export function fitThemeName(title: string, slug: string): string {
    const name = title.length <= MAX_THEME_NAME ? title : capitalizedSlug(slug) || title;

    if (name.length <= MAX_THEME_NAME) {
        return name;
    }

    const cut = name.slice(0, MAX_THEME_NAME);
    const space = cut.lastIndexOf(' ');

    return (space > 8 ? cut.slice(0, space) : cut).trim();
}

export interface ShopifyThemeInfo {
    slug: string;
    title: string;
    version: string;
    author: string;
    documentationUrl: string;
    supportUrl: string;
}

/**
 * Theme metadata for a Site. `title` is the `theme_name`: at most 25 characters. Defaults come from `site.json`; this can be
 * overridden with a `shopify` block:
 *
 *   "shopify": { "themeName": "Acme", "themeSlug": "acme" }
 */
export function resolveShopifyThemeInfo(site: SiteContext): ShopifyThemeInfo {
    const config = (site.config ?? {}) as Record<string, any>;
    const override = (config.shopify ?? {}) as Record<string, string | undefined>;

    const siteName = String(site.name ?? '').trim();

    const rawTitle = clean(
        override.themeName?.trim()
        || config.title?.trim()
        || toLabel(siteName)
        || 'Site',
    );

    const slug = override.themeSlug?.trim()
        ? safeSlug(override.themeSlug)
        : safeSlug(siteName) || 'site';

    const version = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/.test(config.version ?? '')
        ? (config.version as string)
        : '1.0.0';

    const website = config.author?.website?.trim() || 'https://shopify.dev/docs/themes';

    const title = fitThemeName(rawTitle, slug);

    return {
        slug,
        title,
        version,
        author: clean(config.author?.name?.trim() || 'Makelier').slice(0, MAX_THEME_NAME).trim(),
        documentationUrl: website,
        supportUrl: website,
    };
}
