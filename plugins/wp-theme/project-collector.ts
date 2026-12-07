import { createHash } from 'node:crypto';

import { loadSysConfig } from '../../core/config/load-config.ts';
import { discoverPages } from '../../core/discovery/pages.ts';
import { formatHtmlFragment } from '../../core/utils/renderer.ts';

import {
    discoverBlockDefinitions,
} from '../../core/block-editor/block-discovery.ts';

import {
    renderEditorPages,
} from '../../core/block-editor/project/page-renderer.ts';

import {
    createEditorProject,
} from '../../core/block-editor/project/project-loader.ts';

import {
    compileSemanticHtml,
    loadRoutes,
    SlotError,
    wpTarget,
    type RouteMatch,
} from '../../core/engines/semantic-html/index.ts';

import {
    planPage,
    type PagePlan,
} from './page-plan.ts';

import {
    annotateUiKind,
} from './ui-kind.ts';

import {
    localizeHtml,
    localizeValue,
    type LocalizeContext,
} from './html-localizer.ts';

import type {
    BlockAttributeConfig,
    EditorProject,
    PageDefinition,
    RenderedEditorPage,
    SiteContext,
} from '../../core/utils/types.ts';

export interface ThemePageSource {
    page: PageDefinition;

    /** Route and slug of the page (see page-plan.ts). */
    plan: PagePlan;

    /** Localized page body (URL tokens, `data-block-id` markers). */
    body: string;

    cssHrefs: string[];
    jsHrefs: string[];
}

/** A page that became a WordPress template or template part. */
export interface ThemeTemplateSource {
    /** The `pages/` folder it comes from. */
    page: PageDefinition;
    route: RouteMatch;

    /** Template markup (block comments + HTML). */
    markup: string;

    cssHrefs: string[];
    jsHrefs: string[];

    /** Posts per page of the main query, when the page sets one. */
    mainQueryPerPage?: number;
}

export interface ThemeProject {
    /** Same shape as the HTML Editor's project.json. */
    project: EditorProject;

    /** Pages edited in the Customizer (the old flow). */
    pages: ThemePageSource[];

    /** Pages compiled to templates / parts by the Semantic HTML engine. */
    templates: ThemeTemplateSource[];

    /** Changes whenever the exported pages or Blocks change. */
    hash: string;
}

/**
 * Format the page body with Makelier's HTML formatter, so data/pages/<slug>.html
 * is readable instead of one compressed line.
 */
function formatBody(html: string, beautify: boolean): string {
    if (!beautify) {
        return html;
    }

    return `${formatHtmlFragment(html).trimEnd()}\n`;
}

/** Localize the default values of an attribute config tree. */
function localizeDefaults(
    config: BlockAttributeConfig,
    context: LocalizeContext,
): BlockAttributeConfig {
    const copy = { ...config };

    if (copy.default !== undefined) {
        copy.default = localizeValue(copy.default, context);
    }

    if (copy.properties) {
        copy.properties = Object.fromEntries(
            Object.entries(copy.properties).map(
                ([key, item]) => [key, localizeDefaults(item, context)],
            ),
        );
    }

    if (copy.items) {
        copy.items = localizeDefaults(copy.items, context);
    }

    return copy;
}

/**
 * Build the project of the theme.
 *
 * It is the HTML Editor's project (`createEditorProject()` over the pages
 * rendered by `renderEditorPages()`), so Block discovery, Block instance
 * collection and attribute defaults are exactly the same. Two additions:
 *
 *   - URLs are localized (theme URL / page tokens);
 *   - every attribute config gets a `ui` kind (which Customizer control).
 */
export async function collectThemeProject(options: {
    projectRoot: string;
    site: SiteContext;
}): Promise<ThemeProject> {
    const { projectRoot, site } = options;

    const pages = discoverPages(site);

    if (pages.length === 0) {
        throw new Error(
            `[Makelier] No pages found in ${site.paths.pages}.`,
        );
    }

    const blocks = discoverBlockDefinitions(
        site.paths.components,
        {
            onWarning: (message) => console.warn(`[Makelier] ${message}`),
            onError: (name, error) => console.error(
                `[Makelier] Failed to discover Block "${name}":`,
                error,
            ),
        },
    );

    const rendered: RenderedEditorPage[] = [];

    const editorPages = await renderEditorPages({
        projectRoot,
        site,
        pages,
        blocks,
        onPageRendered: (item) => rendered.push(item),
    });

    const context: LocalizeContext = {
        distDir: site.paths.dist,
        pageFiles: new Map(pages.map((page) => [page.htmlFileName, page.slug])),
    };

    // Which pages are Customizer pages, which are templates / parts.
    const routes = loadRoutes(site.root, wpTarget);
    const slotAttribute = routes.settings.slotAttribute ?? wpTarget.slotAttribute;

    const plans = new Map(
        rendered.map((item) => [
            item.page.slug,
            planPage(item.page.slug, item.body, routes.table, {
                enabled: routes.settings.enabled !== false,
                slotAttribute,
            }),
        ]),
    );

    const customizerFiles = new Set(
        rendered
            .filter((item) => plans.get(item.page.slug)!.mode === 'customizer')
            .map((item) => item.page.htmlFileName),
    );

    const base = createEditorProject(
        blocks,
        editorPages.filter((page) => customizerFiles.has(page.path)),
    );

    const project: EditorProject = {
        ...base,

        blocks: base.blocks.map((block) => ({
            ...block,
            config: {
                ...block.config,
                attributes: Object.fromEntries(
                    Object.entries(block.config.attributes ?? {}).map(
                        ([name, config]) => [
                            name,
                            localizeDefaults(
                                annotateUiKind(name, config),
                                context,
                            ),
                        ],
                    ),
                ),
            },
        })),

        pages: base.pages.map((page) => ({
            ...page,
            blocks: page.blocks.map((block) => ({
                ...block,
                attributes: localizeValue(block.attributes, context),
                ...(block.slots
                    ? { slots: localizeValue(block.slots, context) }
                    : {}),
            })),
        })),
    };

    // Same switch as the Site build (`build.html.beautify`, default on).
    const config = await loadSysConfig(projectRoot);
    const beautify = config.build?.html?.beautify ?? true;

    const customizerPages = rendered.filter(
        (item) => plans.get(item.page.slug)!.mode === 'customizer',
    );

    const sources = customizerPages.map((item) => ({
        page: item.page,
        body: formatBody(localizeHtml(item.body, context), beautify),
        cssHrefs: item.cssHrefs,
        jsHrefs: item.jsHrefs,
        plan: plans.get(item.page.slug)!,
    }));

    // Templates and parts. URLs become tokens (resolved when the block renders).
    const templates: ThemeTemplateSource[] = [];
    const taken = new Map<string, string>(
        sources.map((item) => [item.plan.route.template, item.page.slug]),
    );

    for (const item of rendered) {
        const plan = plans.get(item.page.slug)!;

        if (plan.mode !== 'template') {
            continue;
        }

        const previous = taken.get(plan.route.template);

        if (previous) {
            throw new SlotError(
                `pages/${item.page.slug} and pages/${previous} both become ${plan.route.template}. `
                + 'Rename one of them, or change the route in '
                + `${wpTarget.mapFile}.`,
            );
        }

        taken.set(plan.route.template, item.page.slug);

        const result = compileSemanticHtml(
            localizeHtml(item.body, context),
            {
                target: wpTarget,
                route: plan.route,
                source: `pages/${item.page.slug}`,
                autoParts: routes.settings.autoParts,
                slotAttribute: routes.settings.slotAttribute,
            },
        );

        const per = result.reports.mainQueryPerPage;

        templates.push({
            page: item.page,
            route: plan.route,
            markup: result.markup,
            cssHrefs: item.cssHrefs,
            jsHrefs: item.jsHrefs,
            ...(typeof per === 'number' ? { mainQueryPerPage: per } : {}),
        });
    }

    const hash = createHash('sha1')
        .update(JSON.stringify(project))
        .update(sources.map((item) => item.body).join('\n'))
        .update(templates.map((item) => item.markup).join('\n'))
        .digest('hex')
        .slice(0, 12);

    return { project, pages: sources, templates, hash };
}
