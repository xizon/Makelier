
import { discoverPages } from '../../core/discovery/pages.ts';
import { discoverBlockDefinitions } from '../../core/block-editor/index.ts';

import {
    renderEditorPages,
} from '../../core/block-editor/project/page-renderer.ts';

import {
    createEditorProject,
} from '../../core/block-editor/project/project-loader.ts';

import {
    writeEditorProject,
} from './project-writer.ts';

import {
    buildHtmlEditor,
} from './editor-build.ts';

import {
    generateHtmlEditorDocumentation,
} from '../../core/doc/html-ed/generator.ts';

import type {
    SiteContext,
    RenderedEditorPage
} from '../../core/utils/types.ts';


/**
 * Export a (already built) Site together with the standalone HTML Editor.
 *
 * Output:
 * dist/html-editor/
 * ├── index.html
 * ├── project.json
 * └── doc/
 *     ├── index.html
 *     └── assets/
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
    const renderedPages: RenderedEditorPage[] = [];

    const editorPages = await renderEditorPages({
        projectRoot: process.cwd(),
        site,
        pages,
        blocks,

        onPageRendered: (rendered) => {
            renderedPages.push(rendered);
        },
    });

    // 4. Build the standalone Editor application.
    await buildHtmlEditor(site.paths.dist);

    // 5. Create the shared Editor project data.
    const project = createEditorProject(
        blocks,
        editorPages,
    );

    // 6. Write Editor project.json.
    await writeEditorProject({
        outDir: site.paths.dist,
        project,
    });

    // 7. Generate documentation from actual SSR HTML.
    await generateHtmlEditorDocumentation({
        projectRoot: process.cwd(),
        site,
        pages: renderedPages,
        blocks,
    });

    console.log(
        `[Makelier] HTML Editor export completed: ${site.paths.dist}/html-editor`,
    );
}
