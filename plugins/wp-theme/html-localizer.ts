import fs from 'node:fs';
import path from 'node:path';

import {
    parseFragment,
    serialize,
    type DefaultTreeAdapterMap,
} from 'parse5';

/**
 * Localizer
 *
 * The exported pages refer to files by relative path ("./assets/a.png",
 * "about.html"). Inside WordPress neither works:
 *
 *   - files live in the theme folder  -> {{MKL_THEME_URI}}/assets/site/<path>
 *   - other pages are WordPress pages -> {{MKL_PAGE:<slug>}}
 *
 * Both are written as tokens and resolved at request time by the theme,
 * so the theme keeps working when the site URL or permalink structure
 * changes.
 */

export const TOKEN_THEME_URI = '{{MKL_THEME_URI}}';

/** Folder of the built site, inside the theme. */
export const THEME_SITE_DIR = 'assets/site';

export interface LocalizeContext {
    /** The built site (dist/). */
    distDir: string;

    /** Page output file name ("about.html") -> page slug ("about"). */
    pageFiles: Map<string, string>;
}

type Node = DefaultTreeAdapterMap['node'];

const URL_ATTRIBUTES = new Set([
    'src',
    'href',
    'poster',
    'data-src',
    'data-poster',
    'data-href',
    'data-video',
    'data-image',
]);

const SRCSET_ATTRIBUTES = new Set([
    'srcset',
    'data-srcset',
]);

const SKIPPED_PREFIX = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

/**
 * Localize one URL. Returns the value unchanged when it is not a local
 * file or a page.
 */
export function localizeUrl(
    value: string,
    context: LocalizeContext,
): string {
    const trimmed = value.trim();

    if (!trimmed || SKIPPED_PREFIX.test(trimmed)) {
        return value;
    }

    const match = /^([^?#]*)([?#].*)?$/.exec(trimmed);

    if (!match) {
        return value;
    }

    const [, rawPath, suffix = ''] = match;

    const relative = rawPath
        .replace(/^(?:\.\/)+/, '')
        .replace(/^\/+/, '');

    if (!relative) {
        return value;
    }

    const pageSlug = context.pageFiles.get(path.posix.basename(relative));

    if (pageSlug && !relative.includes('/')) {
        return `{{MKL_PAGE:${pageSlug}}}${suffix}`;
    }

    // Never leave dist/ (the value may come from user input).
    const absolute = path.resolve(context.distDir, relative);

    if (
        !absolute.startsWith(path.resolve(context.distDir) + path.sep)
        || !fs.existsSync(absolute)
        || !fs.statSync(absolute).isFile()
    ) {
        return value;
    }

    return `${TOKEN_THEME_URI}/${THEME_SITE_DIR}/${relative}${suffix}`;
}

function localizeSrcset(
    value: string,
    context: LocalizeContext,
): string {
    return value
        .split(',')
        .map((candidate) => {
            const trimmed = candidate.trim();
            const [url, ...descriptor] = trimmed.split(/\s+/);

            if (!url) {
                return trimmed;
            }

            return [localizeUrl(url, context), ...descriptor].join(' ');
        })
        .join(', ');
}

/**
 * Localize every `url(...)` of a piece of CSS.
 */
export function localizeCssUrls(
    css: string,
    context: LocalizeContext,
): string {
    return css.replace(
        /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,
        (_match, quote: string, url: string) =>
            `url(${quote}${localizeUrl(url, context)}${quote})`,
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

    // <template> content lives in a separate fragment.
    if ('content' in node && node.content) {
        visit(node.content as unknown as Node, context);
    }

    if ('childNodes' in node) {
        for (const child of node.childNodes) {
            visit(child, context);
        }
    }
}

/**
 * Localize the URLs of an HTML fragment.
 */
export function localizeHtml(
    html: string,
    context: LocalizeContext,
): string {
    const fragment = parseFragment(html);

    visit(fragment as unknown as Node, context);

    return serialize(fragment);
}

/**
 * Localize the values of a block attribute tree.
 *
 *   "./assets/a.png"        -> token URL (when the file exists in dist/)
 *   "<img src='./a.png'>"   -> the markup is localized
 *   { "$html": "..." }      -> a pre-rendered slot is localized
 *
 * Everything else is returned unchanged.
 */
export function localizeValue<T>(
    value: T,
    context: LocalizeContext,
): T {
    if (typeof value === 'string') {
        const text = value as string;

        const result = /<[a-z!/]/i.test(text)
            ? localizeHtml(text, context)
            : localizeUrl(text, context);

        return result as unknown as T;
    }

    if (Array.isArray(value)) {
        return value.map(
            (item) => localizeValue(item, context),
        ) as unknown as T;
    }

    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value as Record<string, unknown>).map(
                ([key, item]) => [key, localizeValue(item, context)],
            ),
        ) as T;
    }

    return value;
}
