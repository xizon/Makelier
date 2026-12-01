
import { loadSite } from '../../site/load-site.ts';
import { discoverPages } from '../../discovery/pages.ts';

import {
    discoverBlockDefinitions,
} from '../../export/shared/block-editor/block-discovery.ts';

import {
    renderEditorPages,
} from '../../export/html-ed/page-renderer.ts';

import {
    writeEditorProject,
} from '../../export/html-ed/project-writer.ts';

import type {
    DiscoveredSite,
} from '../../utils/types.ts';

export async function runExportHtmlEd(
    sites: DiscoveredSite[],
): Promise<void> {
    for (const item of sites) {
        console.log(
            `\n[Makelier] Exporting HTML Editor project: ${item.name}`,
        );

        const site = loadSite(item.root);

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

        // 4. Write Editor project data.
        await writeEditorProject({
            outDir: site.paths.dist,
            blocks,
            pages: editorPages,
        });

        console.log(
            `[Makelier] HTML Editor export completed: ${site.paths.dist}/html-editor`,
        );
    }
}
