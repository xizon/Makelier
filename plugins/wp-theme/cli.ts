import { loadSite } from '../../core/site/load-site.ts';
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

import { exportWordPressTheme } from './index.ts';

/**
 * CLI: export:wp-theme [site] [--no-build]
 *
 * The theme is made from the built dist/, so the Site is built first
 * (use --no-build to reuse the existing dist/).
 */
export async function run(ctx: PluginRunContext): Promise<void> {
    const build = !ctx.flags.has('no-build');

    for (const item of ctx.sites) {
        console.log(`\n[Makelier] Exporting WordPress theme: ${item.name}`);

        if (build) {
            console.log('[Makelier] Building the site first (use --no-build to skip).');
            await ctx.runBuild([item]);
        }

        await exportWordPressTheme(loadSite(item.root), ctx.projectRoot);
    }
}
