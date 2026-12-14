import { createRequire } from 'node:module';

import type {
    HtmlElement,
    RouteMatch,
    RouteTable,
    SlotContext,
    SlotTarget,
    StructuralContext,
} from '../../../../utils/types.ts';

import { escapeLiquid } from './liquid.ts';
import { paginateOpen } from './slots/loops.ts';
import { sharedSlots } from './slots/index.ts';
import { shopifySlots } from './slots-specific/index.ts';
import { tagLiquid } from './liquid.ts';

const require = createRequire(import.meta.url);

/** The default route table of Shopify (routes.json next to this file). */
const routes = require('./routes.json') as RouteTable;

/**
 * Shopify theme target (Online Store 2.0, Liquid).
 *
 * The slots come in two folders next to each other:
 *
 *   slots/            shared vocabulary (names also found in other targets)
 *   slots-specific/   only Shopify (cart, account, later product, ...)
 *
 * The compiled markup of a page is the body of a section; the exporter adds
 * `{% schema %}`, the template JSON and the layout. Header and footer are
 * section groups of the layout, so there is no `autoParts`.
 */
export const shopifyTarget: SlotTarget = {
    id: 'shopify',
    slotAttribute: 'data-slot',
    mapFile: 'shopify-theme-map.config.json',
    routes,
    slots: { ...sharedSlots, ...shopifySlots },

    wrapStatic: escapeLiquid,

    structural(el: HtmlElement, inner: string, ctx: StructuralContext): string {
        void ctx;

        const attributes = el.attrs
            .filter((attr) => attr.name !== 'data-slot' && attr.name !== 'data-block-id')
            .map((attr) => (attr.value === ''
                ? ` ${attr.name}`
                : ` ${attr.name}="${attr.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`))
            .join('');

        return `<${el.tagName}${attributes}>\n${inner}\n</${el.tagName}>`;
    },

    wrapLoop(loop: SlotContext, inner: string): string {
        return [paginateOpen(loop), inner, tagLiquid('endpaginate')].join('\n');
    },

    partReference(name: string, route: RouteMatch): string {
        void route;

        return `{% render '${name}' %}`;
    },
};
