import { discoverPages } from '../../core/discovery/pages.ts';
import { discoverBlockDefinitions } from '../../core/block-editor/index.ts';
import { renderEditorPages } from '../../core/block-editor/project/page-renderer.ts';

import { writeEditorProject } from './project-writer.ts';
import { buildHtmlEditor } from './editor-build.ts';

import type { SiteContext } from '../../core/utils/types.ts';

/**
 * Export a (already built) Site together with the standalone HTML Editor.
 * Output: `<dist>/html-editor`.
 */
export async function exportHtmlEditor(site: SiteContext): Promise<void> {
    // 1. Discover website pages.
    const pages = discoverPages(site);

    if (pages.length === 0) {
        throw new Error(
            `[Makelier] No pages found in ${site.paths.pages}.`,
        );
    }

    // 2. Discover Block definitions.
    const blocks = discoverBlockDefinitions(
        site.paths.components,
        {
            onWarning: (message) => {
                console.warn(`[Makelier] ${message}`);
            },
            onError: (componentName, error) => {
                console.error(
                    `[Makelier] Failed to discover Block "${componentName}":`,
                    error,
                );
            },
        },
    );

    // 3. Render pages and collect Block instances.
    const editorPages = await renderEditorPages({
        projectRoot: process.cwd(),
        site,
        pages,
        blocks,
    });

    // 4. Build the standalone Editor application.
    await buildHtmlEditor(site.paths.dist);

    // 5. Write Editor project data.
    await writeEditorProject({
        outDir: site.paths.dist,
        blocks,
        pages: editorPages,
    });

    console.log(
        `[Makelier] HTML Editor export completed: ${site.paths.dist}/html-editor`,
    );
}
