import path from 'node:path';
import fs from 'node:fs';

import {
    runBuildWordPressEditor,
    runBuildWordPressView,
    runBuildWordPressTailwind,
} from './build-editor-runner.ts';
import { exportWordPressPlugin } from './plugin-exporter.ts';

import { generateBlockConfigs } from '../../core/processors/generate-block-configs.ts';
import type { SiteContext } from '../../core/utils/types.ts';

/*
The Tailwind build process must be executed after `exportWordPressPlugin()`; otherwise,
the newly generated `assets/tailwind.css` file will be deleted by `exportWordPressPlugin()`.
*/

/**
 * Export a Site as a WordPress block plugin. Output: `<site>/dist-wp-blocks/<slug>`.
 */
export async function exportWordPressBlocks(site: SiteContext): Promise<void> {
    // STEP 0] Clean temporary WordPress entries
    fs.rmSync(
        path.join(site.root, '.makelier', 'wp', '__entries__'),
        { recursive: true, force: true },
    );

    // STEP 1] Generate block configs and entries
    //         (Core's Block metadata layer)
    generateBlockConfigs(site);

    // STEP 2] Editor files
    await runBuildWordPressEditor(site.root);

    // STEP 3] View files
    await runBuildWordPressView(site.root);

    // STEP 4] Plugin files
    const plugin = exportWordPressPlugin(site);

    // STEP 5] Shared Tailwind CSS
    await runBuildWordPressTailwind(
        site.root,
        path.join(site.root, 'dist-wp-blocks', plugin.slug),
    );
}
