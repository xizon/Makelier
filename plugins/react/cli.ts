import { loadSite } from '../../core/site/load-site.ts';
import type { PluginRunContext } from '../../core/plugin-loader/types.ts';

import { exportSiteToReact } from './index.ts';

/** CLI: export:react [site|all] */
export async function run(ctx: PluginRunContext): Promise<void> {
    for (const item of ctx.sites) {
        console.log(`\n[Makelier] Exporting standalone React App: ${item.name}`);

        await exportSiteToReact(loadSite(item.root));
    }
}
