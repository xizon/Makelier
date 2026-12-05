import { loadSite } from '../../core/site/load-site.ts';
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

import { exportHtmlEditor } from './index.ts';

/** CLI: export:html-ed [site] [--no-build] */
export async function run(ctx: PluginRunContext): Promise<void> {
    const build = !ctx.flags.has('no-build');

    for (const item of ctx.sites) {
        console.log(`\n[Makelier] Exporting HTML Editor project: ${item.name}`);

        // The Editor reads the built dist/, so build first (it also clears dist/).
        if (build) {
            console.log('[Makelier] Building the site first (use --no-build to skip).');
            await ctx.runBuild([item]);
        }

        await exportHtmlEditor(loadSite(item.root));
    }
}
