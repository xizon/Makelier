import { h } from 'preact';
import renderToString from 'preact-render-to-string';

import type {
    AttributeValues,
    BlockConfig,
} from '../../../../utils/types.ts';

/**
 * Block Renderer
 *
 * Renders one Block's Template to an HTML string in the Editor, using the
 * Template that the preview page itself registered. The output is therefore
 * identical to the exported page (same markup, same `data-component`).
 *
 * A Block is rendered from two kinds of props:
 *
 * 1. Attributes: editable in the Inspector.
 * 2. Slots: everything else (JSX children, slides, ...). They cannot be
 *    edited, so the exporter stored them as pre-rendered HTML
 *    ({ "$html": "..." }). They are swapped in through text markers,
 *    which survive the renderer's escaping because they are alphanumeric.
 */

export type TemplateFunction = (props: any) => any;

export interface RenderBlockOptions {
    Template: TemplateFunction;
    attributes: AttributeValues;
    slots?: Record<string, unknown>;   // Store structured content data passed to a component
    config: BlockConfig;
}

const SLOT_MARKER_PATTERN = /MKLSLOT(\d+)X/g;
const HTML_CHILDREN_MARKER = 'MKLHTMLCHILDRENX';

function isSlotHtml(
    value: unknown,
): value is { $html: string } {
    return (
        typeof value === 'object'
        && value !== null
        && typeof (value as { $html?: unknown }).$html === 'string'
    );
}

/**
 * Replace every { $html } with a marker and remember its HTML.
 */
function decodeSlot(
    value: unknown,
    store: string[],
): unknown {
    if (isSlotHtml(value)) {
        store.push(value.$html);

        return `MKLSLOT${store.length - 1}X`;
    }

    if (Array.isArray(value)) {
        return value.map((item) => decodeSlot(item, store));
    }

    if (typeof value === 'object' && value !== null) {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                decodeSlot(item, store),
            ]),
        );
    }

    return value;
}

/**
 * Remove scripts and inline handlers from user-entered HTML.
 * The result is only ever inserted into the preview / saved page,
 * but a stray <script> or onerror= should not run while editing.
 */
export function sanitizeHtmlFragment(html: string): string {
    const holder = document.createElement('template');

    holder.innerHTML = html;

    holder.content
        .querySelectorAll('script, style, iframe, object, embed')
        .forEach((element) => element.remove());

    holder.content.querySelectorAll('*').forEach((element) => {
        for (const attr of Array.from(element.attributes)) {
            const name = attr.name.toLowerCase();
            const value = attr.value.replace(/[\s\u0000-\u001f]/g, '');

            if (
                name.startsWith('on')
                || (
                    ['href', 'src', 'xlink:href', 'action'].includes(name)
                    && /^(javascript|data:text\/html)/i.test(value)
                )
            ) {
                element.removeAttribute(attr.name);
            }
        }
    });

    return holder.innerHTML;
}

export function renderBlockHtml(
    options: RenderBlockOptions,
): string {
    const {
        Template,
        attributes,
        slots = {},
        config,
    } = options;

    const store: string[] = [];

    const props: Record<string, unknown> = {
        ...(decodeSlot(slots, store) as Record<string, unknown>),
    };

    for (const [name, value] of Object.entries(attributes)) {
        if (value !== undefined) {
            props[name] = value;
        }
    }

    // `children` declared as an HTML attribute: insert it unescaped.
    const htmlChildren =
        config?.attributes?.children?.type === 'html'
        && typeof attributes.children === 'string'
            ? sanitizeHtmlFragment(attributes.children)
            : null;

    if (htmlChildren !== null) {
        props.children = HTML_CHILDREN_MARKER;
    }

    let html = renderToString(h(Template, props));

    if (htmlChildren !== null) {
        html = html.replace(HTML_CHILDREN_MARKER, () => htmlChildren);
    }

    return html.replace(
        SLOT_MARKER_PATTERN,
        (_match, index: string) => store[Number(index)] ?? '',
    );
}
