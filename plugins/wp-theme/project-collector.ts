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

    /** Localized page body (URL tokens, `data-block-id` markers). */
    body: string;

    cssHrefs: string[];
    jsHrefs: string[];
}

export interface ThemeProject {
    /** Same shape as the HTML Editor's project.json. */
    project: EditorProject;
    pages: ThemePageSource[];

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

    const base = createEditorProject(blocks, editorPages);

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

    const sources = rendered.map((item) => ({
        page: item.page,
        body: formatBody(localizeHtml(item.body, context), beautify),
        cssHrefs: item.cssHrefs,
        jsHrefs: item.jsHrefs,
    }));

    const hash = createHash('sha1')
        .update(JSON.stringify(project))
        .update(sources.map((item) => item.body).join('\n'))
        .digest('hex')
        .slice(0, 12);

    return { project, pages: sources, hash };
}
