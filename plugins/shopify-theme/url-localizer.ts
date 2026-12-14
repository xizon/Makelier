import fs from 'node:fs';
import path from 'node:path';

import {
    parseFragment,
    serialize,
    type DefaultTreeAdapterMap,
} from 'parse5';

import type { AssetPlan } from './assets.ts';

/**
 * The built pages refer to files by relative path ("./assets/a.png",
 * "about.html"). In a Shopify theme:
 *
 *   - files are theme assets          -> {{ 'a.png' | asset_url }}
 *   - other pages are store pages     -> /pages/about, the cart, the search ...
 *
 * They are first written as tokens without braces (`[[MKL_ASSET:a.png]]`):
 * the compiler escapes Liquid syntax in static markup, and tokens must
 * survive that. `resolveTokens()` turns them into Liquid after compiling.
 */

export interface LocalizeContext {
    distDir: string;
    assets: AssetPlan;

    /** Page output file ("about.html") → page slug ("about"). */
    pageFiles: Map<string, string>;
}

type Node = DefaultTreeAdapterMap['node'];

const URL_ATTRIBUTES = new Set([
    'src', 'href', 'poster', 'data-src', 'data-poster', 'data-href', 'data-video', 'data-image',
]);

const SRCSET_ATTRIBUTES = new Set(['srcset', 'data-srcset']);

const SKIPPED = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

export const assetToken = (name: string): string => `[[MKL_ASSET:${name}]]`;
export const pageToken = (slug: string): string => `[[MKL_PAGE:${slug}]]`;

export function localizeUrl(value: string, context: LocalizeContext): string {
    const trimmed = value.trim();

    if (!trimmed || SKIPPED.test(trimmed)) {
        return value;
    }

    const match = /^([^?#]*)([?#].*)?$/.exec(trimmed);

    if (!match) {
        return value;
    }

    const [, rawPath, suffix = ''] = match;
    const relative = rawPath.replace(/^(?:\.\/)+/, '').replace(/^\/+/, '');

    // "./" and "/" are the home page of the site.
    if (!relative) {
        return /^(?:\.\/|\/|\.)$/.test(rawPath) ? `${pageToken('index')}${suffix}` : value;
    }

    const slug = context.pageFiles.get(path.posix.basename(relative));

    if (slug && !relative.includes('/')) {
        return `${pageToken(slug)}${suffix}`;
    }

    const flat = context.assets.files.get(path.posix.normalize(relative));

    if (!flat) {
        return value;
    }

    // Never leave dist/ (the value may come from user input).
    const absolute = path.resolve(context.distDir, relative);

    if (!absolute.startsWith(path.resolve(context.distDir) + path.sep) || !fs.existsSync(absolute)) {
        return value;
    }

    // Query strings do not work on asset_url; the file name is already unique.
    return `${assetToken(flat)}${suffix.startsWith('#') ? suffix : ''}`;
}

function localizeSrcset(value: string, context: LocalizeContext): string {
    return value
        .split(',')
        .map((candidate) => {
            const [url, ...descriptor] = candidate.trim().split(/\s+/);

            return url ? [localizeUrl(url, context), ...descriptor].join(' ') : candidate.trim();
        })
        .join(', ');
}

export function localizeCssUrls(css: string, context: LocalizeContext): string {
    return css.replace(
        /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,
        (_match, quote: string, url: string) => `url(${quote}${localizeUrl(url, context)}${quote})`,
    );
}

function visit(node: Node, context: LocalizeContext): void {
    if ('attrs' in node && 'tagName' in node) {
        for (const attr of node.attrs) {
            const name = attr.name.toLowerCase();

            if (URL_ATTRIBUTES.has(name)) {
                attr.value = localizeUrl(attr.value, context);
            } else if (SRCSET_ATTRIBUTES.has(name)) {
                attr.value = localizeSrcset(attr.value, context);
            } else if (name === 'style') {
                attr.value = localizeCssUrls(attr.value, context);
            }
        }
    }

    if ('tagName' in node && node.tagName === 'style') {
        for (const child of node.childNodes) {
            if ('value' in child) {
                child.value = localizeCssUrls(child.value, context);
            }
        }
    }

    if ('content' in node && node.content) {
        visit(node.content as unknown as Node, context);
    }

    if ('childNodes' in node) {
        for (const child of node.childNodes) {
            visit(child, context);
        }
    }
}

export function localizeHtml(html: string, context: LocalizeContext): string {
    const fragment = parseFragment(html);

    visit(fragment as unknown as Node, context);

    return serialize(fragment);
}

/** Liquid for a link to the page `slug`. */
export type PageHref = (slug: string) => string;

/** Replace the tokens by Liquid (after compiling). */
export function resolveTokens(markup: string, pageHref: PageHref): string {
    return markup
        .replace(/\[\[MKL_ASSET:([^\]]+)\]\]/g, (_m, name: string) => `{{ '${name}' | asset_url }}`)
        .replace(/\[\[MKL_PAGE:([^\]]+)\]\]/g, (_m, slug: string) => pageHref(slug));
}
