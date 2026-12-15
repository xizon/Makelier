import { loadSite } from '../../core/site/load-site.ts';
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

import { exportShopifyTheme } from './index.ts';
import { formatNextSteps } from './next-steps.ts';
import { reportThemeCheck, runThemeCheck } from './theme-check.ts';

/**
 * CLI: export:shopify-theme [site] [--no-build] [--check]
 *
 * --check runs Shopify's theme check on the result (when @shopify/theme-check-node
 * is installed) and fails the command on errors.
 *
 * The theme is made from the built dist/, so the Site is built first
 * (use --no-build to reuse the existing dist/).
 */
export async function run(ctx: PluginRunContext): Promise<void> {
    const build = !ctx.flags.has('no-build');

    for (const item of ctx.sites) {
        console.log(`\n[Makelier] Exporting Shopify theme: ${item.name}`);

        if (build) {
            console.log('[Makelier] Building the site first (use --no-build to skip).');
            await ctx.runBuild([item]);
        }

        const { themeDir, alternates, docDir } = await exportShopifyTheme(loadSite(item.root), ctx.projectRoot);

        if (ctx.flags.has('check') && !reportThemeCheck(await runThemeCheck(themeDir))) {
            process.exitCode = 1;
        }

        console.log(formatNextSteps({ themeDir, projectRoot: ctx.projectRoot, alternates, docDir }));
    }
}
