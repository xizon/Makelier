import { createRequire } from 'node:module';

import type {
    HtmlElement,
    RouteTable,
    SlotContext,
    SlotTarget,
    StructuralContext,
} from '../../../../utils/types.ts';

import {
    block,
    html,
    structuralElement,
    wrapper,
} from './blocks.ts';

import { queryAttributes, wpSlots } from './slots.ts';

const require = createRequire(import.meta.url);

/** The default route table of WordPress (routes.json next to this file). */
const routes = require('./routes.json') as RouteTable;

/**
 * WordPress block theme target.
 *
 * Slots live in `slots.ts` (one function per slot); another target
 * (e.g. Shopify) has its own `slots.ts`, `routes.json` and this file.
 */
export const wpTarget: SlotTarget = {
    id: 'wp',
    slotAttribute: 'data-slot',
    mapFile: 'wp-theme-map.config.json',
    routes,
    slots: wpSlots,
    autoParts: { before: 'header', after: 'footer' },

    wrapStatic: html,

    structural(el: HtmlElement, inner: string, ctx: StructuralContext): string {
        return structuralElement(el, inner, ctx.classes, ctx.id);
    },

    wrapLoop(loop: SlotContext, inner: string): string {
        if (loop.slot.name === 'comments') {
            return wrapper('comments', {}, 'div', 'wp-block-comments', [], inner);
        }

        return wrapper('query', queryAttributes(loop), 'div', 'wp-block-query', [], inner);
    },

    partReference(name: string): string {
        return block('template-part', {
            slug: name,
            area: name === 'header' || name === 'footer' ? name : undefined,
            tagName: 'div',
        });
    },
};
