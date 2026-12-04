import { loadSite } from '../../site/load-site.ts';

import {
    exportWordPressTheme,
} from '../../export/wp-theme/index.ts';

import type {
    DiscoveredSite,
    ExportWpThemeOptions,
} from '../../utils/types.ts';

import { runBuild } from './build.ts';

/**
 * Export a Site as a customizable WordPress block theme.
 *
 * Like the HTML Editor export, it reads the built `dist/`, so the Site is
 * built first (use --no-build to reuse the existing dist/).
 */
export async function runExportWpTheme(
    sites: DiscoveredSite[],
    options: ExportWpThemeOptions = {},
): Promise<void> {
    const { build = true } = options;

    for (const item of sites) {
        console.log(`\n[Makelier] Exporting WordPress theme: ${item.name}`);

        if (build) {
            console.log(
                '[Makelier] Building the site first (use --no-build to skip).',
            );

            await runBuild([item]);
        }

        await exportWordPressTheme(loadSite(item.root), process.cwd());
    }
}
