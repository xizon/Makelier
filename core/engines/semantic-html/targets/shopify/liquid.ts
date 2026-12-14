/**
 * Liquid helpers shared by the slots of the Shopify target.
 *
 * Unlike WordPress (block comments), the output of a Shopify slot is plain
 * markup: the slot keeps its tag and attributes, and Liquid goes inside.
 */

import { childNodesOf, isElement, serializeAttributes } from '../../dom.ts';

import type {
    ArgSpec,
    HtmlElement,
    SlotContext,
    SlotDefinition,
    SlotFn,
    SlotSpec,
} from '../../../../utils/types.ts';

export const define = (spec: SlotSpec, run: SlotFn): SlotDefinition => ({ spec, run });

export const text = (values?: string[], pattern?: string): ArgSpec => ({ type: 'string', values, pattern });
export const flag: ArgSpec = { type: 'boolean' };
export const number: ArgSpec = { type: 'number' };

/** Elements without a closing tag. */
const VOID_TAGS = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);

/**
 * Static markup that happens to contain Liquid syntax must stay text.
 * `{{ '{{' }}` prints `{{`, so no `{% raw %}` block is needed (and the asset
 * placeholders of the exporter, which sit next to this text, still work).
 */
export function escapeLiquid(html: string): string {
    return html.replace(/\{\{|\{%/g, (match) => `{{ '${match}' }}`);
}

/** Escape text that goes inside a Liquid string literal ('...'). */
export function liquidString(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/** The element of the slot, with its own attributes, around `inner`. */
export function wrapElement(
    ctx: SlotContext,
    inner: string,
    options: { omit?: string[]; extra?: string; tag?: string } = {},
): string {
    const tag = options.tag ?? ctx.tag;
    const attributes = ctx.attributes({ omit: options.omit }) + (options.extra ?? '');

    if (VOID_TAGS.has(tag)) {
        return `<${tag}${attributes}>`;
    }

    return `<${tag}${attributes}>${inner}</${tag}>`;
}

/** Attributes of any element, without the slot attribute. */
export function attributesOf(ctx: SlotContext, el: HtmlElement, omit: string[] = []): string {
    return serializeAttributes(el, [ctx.slotAttribute, 'data-block-id', ...omit]);
}

/** Wrap Liquid statements so they leave no blank lines in the output. */
export const tagLiquid = (code: string): string => `{%- ${code} -%}`;

/** First descendant of the slot element with this tag (to copy its classes). */
export function firstDescendant(ctx: SlotContext, tag: string): HtmlElement | undefined {
    const walk = (nodes: ReturnType<typeof childNodesOf>): HtmlElement | undefined => {
        for (const node of nodes) {
            if (!isElement(node)) {
                continue;
            }

            if (node.tagName === tag) {
                return node;
            }

            const inner = walk(childNodesOf(node));

            if (inner) {
                return inner;
            }
        }

        return undefined;
    };

    return walk(childNodesOf(ctx.el));
}

/** The class attribute value of an element ("" when it has none). */
export const classValue = (el: HtmlElement | undefined): string => (
    el?.attrs.find((attr) => attr.name === 'class')?.value.trim() ?? ''
);

/**
 * The attributes of the slot element as parameters of a Liquid form tag:
 * `, class: 'a b', id: 'x'`. (`{% form 'product', product, class: 'a' %}`)
 */
export function formParams(ctx: SlotContext, omit: string[] = []): string {
    const skipped = [ctx.slotAttribute, 'data-block-id', 'action', 'method', ...omit];

    return ctx.el.attrs
        .filter((attr) => !skipped.includes(attr.name) && /^[a-z][\w-]*$/i.test(attr.name))
        .map((attr) => `, ${attr.name}: '${liquidString(attr.value || attr.name)}'`)
        .join('');
}

/**
 * An `<input>` with fixed attributes. When the slot element is an input it
 * keeps its own attributes; any other element wraps the input.
 */
export function inputElement(ctx: SlotContext, fixed: string, owned: string[]): string {
    if (ctx.tag === 'input') {
        return `<input${ctx.attributes({ omit: owned })}${fixed}>`;
    }

    return wrapElement(ctx, `<input${fixed}>`);
}
