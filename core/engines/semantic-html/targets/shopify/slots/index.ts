/**
 * Shared vocabulary: slots that other targets have too (same name, same
 * arguments), here written in Liquid. Slots only Shopify has live in
 * `../slots-specific/`.
 */

import type { SlotDefinition } from '../../../../../utils/types.ts';

import {
    author,
    content,
    date,
    excerpt,
    image,
    permalink,
    terms,
    title,
} from './content.ts';

import {
    noResults,
    pagination,
    post,
    posts,
} from './loops.ts';

import {
    logo,
    nav,
    part,
    searchForm,
    siteTitle,
} from './site.ts';

export const sharedSlots: Record<string, SlotDefinition> = {
    // Loops
    posts,
    post,
    pagination,
    'no-results': noResults,

    // Fields
    title,
    permalink,
    image,
    excerpt,
    content,
    date,
    author,
    terms,

    // Page frame
    'site-title': siteTitle,
    logo,
    nav,
    'search-form': searchForm,
    part,
};
