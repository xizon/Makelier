/**
 * Semantic HTML Engine
 *
 * Compiles the server-rendered, semantic HTML of a page (elements marked with
 * `data-slot`) into the template markup of an export target.
 *
 * No required dependency beyond "parse5".
 */
/*

pages/<name>/index.tsx ──SSR──▶ HTML
                                   │
   route table (routes.json  ◀─────┤  pages/<name> → templates/…, parts/…
   + <target>-map.config.json)     │
                                   ▼
                              parse5 AST
                                   │
        static elements ───────────┼───────── kept (Custom HTML)
        elements with slots ───────┼───────── keep tag + classes
        data-slot elements ────────┘
                                   │  one function per slot (targets/<id>/slots.ts)
                                   ▼
                          template markup of the target

Targets
    targets/wp/        WordPress block theme   (wp:query, wp:post-title, ...)
    targets/shopify/   Shopify theme (Liquid); slots/ = shared vocabulary,
                       slots-specific/ = Shopify only, plus routes.json

*/

export { compileSemanticHtml } from './compile.ts';
export { parseSlot } from './parse-slot.ts';
export { loadRoutes, matchRoute } from './routes.ts';
export { SlotError, printSlotError, printSlotWarning } from './errors.ts';
export { wpTarget } from './targets/wp/index.ts';
export { shopifyTarget } from './targets/shopify/index.ts';

export type {
    CompileOptions,
    CompileResult,
    RouteEntry,
    RouteMatch,
    RouteTable,
    SlotContext,
    SlotDefinition,
    SlotTarget,
} from '../../utils/types.ts';

export type { LoadedRoutes, MapSettings } from './routes.ts';

import { parseHtmlFragment, walkElements, getAttr } from './dom.ts';

/** True when the HTML has at least one slot element. */
export function hasSlots(html: string, slotAttribute = 'data-slot'): boolean {
    let found = false;

    walkElements(parseHtmlFragment(html), (el) => {
        if (getAttr(el, slotAttribute) !== undefined) {
            found = true;
        }
    });

    return found;
}
