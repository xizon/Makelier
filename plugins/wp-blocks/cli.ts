import { loadSite } from '../../core/site/load-site.ts';
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

import { exportWordPressBlocks } from './index.ts';

/** CLI: export:wp-blocks [site] */
export async function run(ctx: PluginRunContext): Promise<void> {
    for (const item of ctx.sites) {
        console.log(`\n[Makelier] Exporting WordPress blocks: ${item.name}`);

        await exportWordPressBlocks(loadSite(item.root));
    }
}
