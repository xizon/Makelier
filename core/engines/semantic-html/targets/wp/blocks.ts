/**
 * WordPress block markup helpers.
 *
 * The markup follows what Gutenberg saves, so templates open in the Site
 * Editor without "block recovery" prompts:
 *
 *   - dynamic blocks are self closing:      <!-- wp:post-title /-->
 *   - container blocks keep their wrapper:  group, query, comments
 *   - some containers have no wrapper:      post-template, query-pagination
 */

import type { HtmlElement } from '../../../../utils/types.ts';

export const GROUP_TAGS = ['div', 'header', 'main', 'section', 'article', 'aside', 'footer'];

export type BlockAttributes = Record<string, unknown>;

/** Attribute JSON, escaped the way WordPress does (serialize_block_attributes). */
export function attributesJson(attributes: BlockAttributes): string {
    const clean = Object.fromEntries(
        Object.entries(attributes).filter(([, value]) => value !== undefined),
    );

    if (Object.keys(clean).length === 0) {
        return '';
    }

    const json = JSON.stringify(clean)
        .replace(/--/g, '\\u002d\\u002d')
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\\"/g, '\\u0022');

    return ` ${json}`;
}

/** `<!-- wp:name {...} /-->` */
export function block(name: string, attributes: BlockAttributes = {}): string {
    return `<!-- wp:${name}${attributesJson(attributes)} /-->`;
}

/** `<!-- wp:name {...} -->` inner `<!-- /wp:name -->` (no wrapper element). */
export function container(
    name: string,
    attributes: BlockAttributes,
    inner: string,
): string {
    return `<!-- wp:${name}${attributesJson(attributes)} -->\n${inner}\n<!-- /wp:${name} -->`;
}

/** A container block that saves its own wrapper element. */
export function wrapper(
    name: string,
    attributes: BlockAttributes,
    tag: string,
    className: string,
    classes: string[],
    inner: string,
    id?: string,
): string {
    const all = [className, ...classes].filter(Boolean).join(' ');
    const idAttribute = id ? ` id="${escapeAttribute(id)}"` : '';

    return container(
        name,
        attributes,
        `<${tag} class="${escapeAttribute(all)}"${idAttribute}>${inner ? `\n${inner}\n` : ''}</${tag}>`,
    );
}

export function escapeAttribute(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** className / anchor attributes shared by every block. */
export function common(classes: string[], id?: string): BlockAttributes {
    return {
        ...(classes.length > 0 ? { className: classes.join(' ') } : {}),
        ...(id ? { anchor: id } : {}),
    };
}

/** Static HTML as a Custom HTML block. */
export function html(content: string): string {
    return `<!-- wp:html -->\n${content}\n<!-- /wp:html -->`;
}

/** wp:group that keeps the tag (div, section, article, ...) and classes. */
export function group(
    tag: string,
    classes: string[],
    id: string | undefined,
    inner: string,
    attributes: BlockAttributes = {},
): string {
    return wrapper(
        'group',
        {
            ...(tag !== 'div' ? { tagName: tag } : {}),
            ...common(classes, id),
            ...attributes,
        },
        tag,
        'wp-block-group',
        classes,
        inner,
        id,
    );
}

/**
 * An element that only holds slots: `ul`, `nav`, `form`, ... are no group
 * tags, so the element is written as raw HTML around the blocks.
 */
export function structuralElement(
    el: HtmlElement,
    inner: string,
    classes: string[],
    id: string | undefined,
): string {
    const tag = el.tagName;

    if (GROUP_TAGS.includes(tag)) {
        return group(tag, classes, id, inner);
    }

    const classAttribute = classes.length > 0 ? ` class="${escapeAttribute(classes.join(' '))}"` : '';
    const idAttribute = id ? ` id="${escapeAttribute(id)}"` : '';

    return [
        html(`<${tag}${classAttribute}${idAttribute}>`),
        inner,
        html(`</${tag}>`),
    ].filter(Boolean).join('\n\n');
}

/** Heading level of a tag: h1..h6 → 1..6, anything else → 0. */
export function levelOf(tag: string): number {
    const match = /^h([1-6])$/.exec(tag);

    return match ? Number(match[1]) : 0;
}
