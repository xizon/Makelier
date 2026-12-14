import { discoverPages } from '../../core/discovery/pages.ts';
import { discoverBlockDefinitions } from '../../core/block-editor/block-discovery.ts';
import { renderEditorPages } from '../../core/block-editor/project/page-renderer.ts';

import {
    compileSemanticHtml,
    loadRoutes,
    matchRoute,
    shopifyTarget,
    SlotError,
    type RouteTable,
} from '../../core/engines/semantic-html/index.ts';

import type {
    PageDefinition,
    RenderedEditorPage,
    SiteContext,
} from '../../core/utils/types.ts';

import { planAssets, type AssetPlan } from './assets.ts';
import { DEFAULT_PAGES, DEFAULTS_CSS, ESSENTIAL, readDefaultPage } from './defaults.ts';
import { extractSettings, resolveSettingTokens, type SchemaSetting } from './settings.ts';
import { planShopifyPage, templateParts, type ShopifyPagePlan } from './page-plan.ts';

import {
    localizeHtml,
    resolveTokens,
    type LocalizeContext,
    type PageHref,
} from './url-localizer.ts';


export interface ShopifyPageSource {
    page: PageDefinition;
    plan: ShopifyPagePlan;

    /** Liquid, tokens resolved: the body of the section / snippet. */
    markup: string;

    /** Built stylesheets / scripts of the page, relative to dist/. */
    cssHrefs: string[];
    jsHrefs: string[];

    /** Facts the slots reported (e.g. `usesLogo`). */
    reports: Record<string, unknown>;

    /** Theme editor settings of the section (from the props of its components). */
    settings: SchemaSetting[];

    /** What was left as built in the theme editor, and why. */
    notes: string[];

    /** Added by the export because the Site has no page for this template. */
    isDefault?: boolean;

    /** Files of assets/ (flat names) that only this page loads, besides cssHrefs. */
    extraCss?: string[];
}

export interface ShopifyProject {
    pages: ShopifyPageSource[];
    assets: AssetPlan;

    /** Whole set of default templates (and gift_card.liquid) was added. */
    defaults?: boolean;
}

/** What every real page of the Site loads: the default pages get it too, so they look like the rest. */
function commonAssets(real: ShopifyPageSource[]): { css: string[]; js: string[] } {
    const templates = real.filter((item) => item.plan.route.kind === 'template');
    const pool = templates.length > 0 ? templates : real;

    const shared = (pick: (item: ShopifyPageSource) => string[]): string[] => (
        pool.length === 0
            ? []
            : pick(pool[0]).filter((href) => pool.every((item) => pick(item).includes(href)))
    );

    return { css: shared((item) => item.cssHrefs), js: shared((item) => item.jsHrefs) };
}

/**
 * The templates a Shopify theme needs and the Site does not have, from `defaults/`.
 *
 * `all: false` only adds what the theme cannot work without (home page, plain page).
 * The home page is skipped when the Site has `pages/home`: the exporter reuses that.
 */
export function createDefaultPages(real: ShopifyPageSource[], table: RouteTable, all: boolean): ShopifyPageSource[] {
    const taken = new Set(real.map((item) => item.plan.route.template));
    const hasHome = real.some((item) => item.plan.route.name === 'page.home');
    const common = commonAssets(real);
    const added: ShopifyPageSource[] = [];

    for (const entry of DEFAULT_PAGES) {
        const route = matchRoute(entry.name, table);

        if (!route || taken.has(route.template) || (!all && !ESSENTIAL.includes(entry.name)) || (entry.name === 'index' && hasHome)) {
            continue;
        }

        const source = readDefaultPage(entry);
        const result = entry.liquid
            ? { markup: source, reports: {} as Record<string, unknown> }
            : compileSemanticHtml(source, { target: shopifyTarget, route, source: `defaults/${entry.name}` });

        added.push({
            page: { slug: entry.name, htmlFileName: `${entry.name}.html`, bodyClass: 'page', seo: {} } as unknown as PageDefinition,
            plan: { name: entry.name, route, matched: true },
            markup: result.markup,
            cssHrefs: common.css,
            jsHrefs: common.js,
            reports: result.reports,
            settings: [],
            notes: [],
            isDefault: true,
            extraCss: [DEFAULTS_CSS],
        });
    }

    return added;
}

const ROOT = "{{ routes.root_url | remove_last: '/' }}";

/** Liquid link to another page of the site, by what the page becomes. */
export function createPageHref(plans: Map<string, ShopifyPagePlan>): PageHref {
    return (slug) => {
        if (slug === 'index') {
            return '{{ routes.root_url }}';
        }

        const plan = plans.get(slug);
        const { family, suffix } = templateParts(plan?.route.name ?? '');

        switch (family) {
            case 'index':
                return '{{ routes.root_url }}';
            case 'cart':
                return '{{ routes.cart_url }}';
            case 'search':
                return '{{ routes.search_url }}';
            case 'list-collections':
                return '{{ routes.collections_url }}';
            case 'product':
                return '{{ routes.all_products_collection_url }}';
            case 'page':
                return `${ROOT}/pages/${suffix || slug}`;
            default:
                return `${ROOT}/pages/${slug}`;
        }
    };
}

/**
 * Render the pages of the built Site and compile them to Liquid.
 *
 * Every page becomes a template (with a section), a section (`parts-<name>`)
 * or a snippet (`snippets-<name>`), see `targets/shopify/routes.json`.
 */
export async function collectShopifyProject(options: {
    projectRoot: string;
    site: SiteContext;
}): Promise<ShopifyProject> {
    const { projectRoot, site } = options;

    const pages = discoverPages(site);

    if (pages.length === 0) {
        throw new Error(`[Makelier] No pages found in ${site.paths.pages}.`);
    }

    const blocks = discoverBlockDefinitions(site.paths.components, {
        onWarning: (message) => console.warn(`[Makelier] ${message}`),
        onError: (name, error) => console.error(`[Makelier] Failed to discover Block "${name}":`, error),
    });

    const rendered: RenderedEditorPage[] = [];

    const editorPages = await renderEditorPages({
        projectRoot,
        site,
        pages,
        blocks,
        onPageRendered: (item) => rendered.push(item),
    });

    const instancesByFile = new Map(editorPages.map((entry) => [entry.path, entry.blocks]));
    const assets = planAssets(site.paths.dist);

    const context: LocalizeContext = {
        distDir: site.paths.dist,
        assets,
        pageFiles: new Map(pages.map((page) => [page.htmlFileName, page.slug])),
    };

    const routes = loadRoutes(site.root, shopifyTarget);
    const enabled = routes.settings.enabled !== false;

    const plans = new Map(
        rendered.map((item) => [
            item.page.slug,
            planShopifyPage(item.page.slug, routes.table, enabled),
        ]),
    );

    const pageHref = createPageHref(plans);
    const taken = new Map<string, string>();
    const sources: ShopifyPageSource[] = [];

    for (const item of rendered) {
        const plan = plans.get(item.page.slug)!;

        if (plan.route.kind === 'part' || plan.route.kind === 'layout') {
            throw new SlotError(
                `pages/${item.page.slug} → ${plan.route.template}: Shopify has no "${plan.route.kind}" `
                + 'files here (the layout is generated). Use templates/, sections/ or snippets/.',
            );
        }

        const previous = taken.get(plan.route.template);

        if (previous) {
            throw new SlotError(
                `pages/${item.page.slug} and pages/${previous} both become ${plan.route.template}. `
                + `Rename one of them, or change the route in ${shopifyTarget.mapFile}.`,
            );
        }

        taken.set(plan.route.template, item.page.slug);

        const localized = localizeHtml(item.body, context);

        // Props of the components become settings of the section (not for snippets).
        const editable = plan.route.kind === 'snippet'
            ? { html: localized, settings: [], notes: [] }
            : extractSettings(localized, instancesByFile.get(item.page.htmlFileName) ?? [], blocks, context);

        const result = compileSemanticHtml(editable.html, {
            target: shopifyTarget,
            route: plan.route,
            source: `pages/${item.page.slug}`,
            slotAttribute: routes.settings.slotAttribute,
        });

        sources.push({
            page: item.page,
            plan,
            markup: resolveSettingTokens(resolveTokens(result.markup, pageHref)),
            cssHrefs: item.cssHrefs,
            jsHrefs: item.jsHrefs,
            reports: result.reports,
            settings: editable.settings,
            notes: editable.notes,
        });
    }

    const config = ((site.config ?? {}) as Record<string, any>).shopify ?? {};
    const all = config.defaults !== false;

    return {
        pages: [...sources, ...createDefaultPages(sources, routes.table, all)],
        assets,
        defaults: all,
    };
}
