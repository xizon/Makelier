import { parseFragment, serialize, type DefaultTreeAdapterMap } from 'parse5';

import { getAttributeTypes } from '../../core/block-editor/attribute-schema.ts';

import type {
    AttributeValues,
    BlockAttributeConfig,
    DiscoveredBlock,
} from '../../core/utils/types.ts';

import { localizeUrl, type LocalizeContext } from './url-localizer.ts';

/**
 * Theme editor settings from the props of the components.
 *
 * A component of a page has props with a type (`string`, `textarea`, `html`,
 * `image`, `color`, ...), set by its `@control` tags. In the theme editor a
 * merchant should change them, so each one becomes a setting of the section
 * of the page, with the current value as default, and the place where the
 * value is shown is replaced by `{{ section.settings.<id> }}`.
 *
 * The value is found in the rendered markup by comparing it with the text and
 * the attributes of the component's root element (and its children, not those
 * of a nested component). A prop whose value cannot be found is not offered,
 * so the editor never shows a setting that changes nothing.
 *
 * Numbers, booleans and choices change the structure of the markup (classes,
 * layout), not a place that holds the value, so they stay as built.
 */

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];
type TextNode = DefaultTreeAdapterMap['textNode'];
type Attribute = Element['attrs'][number];

export interface SchemaSetting {
    type: string;
    id?: string;
    label?: string;
    default?: string;
    info?: string;
    content?: string;
}

export interface ExtractedSettings {
    html: string;
    settings: SchemaSetting[];

    /** What was left as built, and why (shown in the export report). */
    notes: string[];
}

export interface InstanceValues {
    id: string;
    name: string;
    attributes: AttributeValues;
}

type Kind = 'text' | 'textarea' | 'html' | 'image' | 'color';

interface Field {
    id: string;
    label: string;
    info?: string;
    kind: Kind;
    value: string;

    /** Normalized value, used to compare with the markup. */
    norm: string;

    /** Image: the flat name of the asset the markup uses. */
    asset?: string;
}

type Slot =
    | { kind: 'text'; node: TextNode; norm: string }
    | { kind: 'attr'; attr: Attribute; norm: string }
    | { kind: 'inner'; el: Element; norm: string };

const MAX_ITEMS = 12;
const MAX_DEPTH = 4;
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Attributes that never hold a prop value. */
const IGNORED_ATTRIBUTES = new Set(['class', 'id', 'data-block-id', 'data-component', 'data-slot', 'style']);

/** "brandName" / "brand_name" / "BrandName" → "Brand Name". */
export function humanize(value: string): string {
    const words = value
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim();

    return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A link inside the site ("./", "/x", "pricing.html"): Shopify has other addresses for pages. */
const INTERNAL_LINK = /^(?:\.{1,2}\/|\/(?!\/)|[\w-]+\.html(?:[?#].*)?$)/;

const normalize = (value: string): string => value.replace(/\s+/g, ' ').trim();

const idPart = (value: string | number): string => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

export const settingToken = (id: string, mode: 'text' | 'area' | 'html' | 'raw' | 'image', asset?: string): string => (
    asset ? `[[MKL_SET:${id}|${mode}|${asset}]]` : `[[MKL_SET:${id}|${mode}]]`
);

/** Liquid for the tokens; run after compiling (see `resolveTokens`). */
export function resolveSettingTokens(markup: string): string {
    return markup.replace(
        /\[\[MKL_SET:([a-z0-9_]+)\|(text|area|html|raw|image)(?:\|([^\]]+))?\]\]/g,
        (_match, id: string, mode: string, asset?: string) => {
            const value = `section.settings.${id}`;

            switch (mode) {
                case 'text':
                    return `{{ ${value} | escape }}`;
                case 'area':
                    return `{{ ${value} | escape | newline_to_br }}`;
                case 'image':
                    return `{%- if ${value} != blank -%}{{ ${value} | image_url: width: 2000 }}{%- else -%}{{ '${asset}' | asset_url }}{%- endif -%}`;
                default:
                    return `{{ ${value} }}`;
            }
        },
    );
}

// ---- 1. Fields: the editable values of an instance --------------------------------

function kindOf(type: string | undefined, value: string): Kind | null {
    switch (type) {
        case 'textarea':
            return 'textarea';
        case 'html':
            return 'html';
        case 'image':
            return 'image';
        case 'color':
            return HEX.test(value) ? 'color' : 'text';
        case 'video':
        case 'icon':
            return null;
        default:
            return /\n/.test(value) || value.length > 200 ? 'textarea' : 'text';
    }
}

function collectFields(
    value: unknown,
    config: BlockAttributeConfig | undefined,
    path: Array<string | number>,
    labels: string[],
    base: string,
    out: Field[],
    skipped: Set<string>,
    context: LocalizeContext,
    depth = 0,
): void {
    const key = String(path[0]);

    if (depth > MAX_DEPTH) {
        return;
    }

    if (typeof value === 'string') {
        if (!value.trim()) {
            return;
        }

        const kind = kindOf(config ? getAttributeTypes(config)[0] : undefined, value);

        if (kind !== 'image' && kind !== 'html' && INTERNAL_LINK.test(value.trim())) {
            skipped.add('links inside the site');

            return;
        }

        if (!kind) {
            skipped.add(`${key} (${config ? getAttributeTypes(config)[0] : 'value'})`);

            return;
        }

        let asset: string | undefined;

        if (kind === 'image') {
            asset = /^\[\[MKL_ASSET:([^\]]+)\]\]$/.exec(localizeUrl(value, context))?.[1];

            if (!asset) {
                skipped.add(`${key} (image outside of the build)`);

                return;
            }
        }

        out.push({
            id: `${base}__${path.map(idPart).join('_')}`,
            label: labels.join(' › '),
            info: config?.help,
            kind,
            value,
            norm: normalize(value),
            asset,
        });

        return;
    }

    if (Array.isArray(value)) {
        value.slice(0, MAX_ITEMS).forEach((item, index) => collectFields(
            item,
            config?.items,
            [...path, index],
            [...labels, `${index + 1}`],
            base,
            out,
            skipped,
            context,
            depth + 1,
        ));

        return;
    }

    if (value && typeof value === 'object') {
        for (const [name, inner] of Object.entries(value)) {
            collectFields(
                inner,
                config?.properties?.[name],
                [...path, name],
                [...labels, config?.properties?.[name]?.label ?? humanize(name)],
                base,
                out,
                skipped,
                context,
                depth + 1,
            );
        }

        return;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        skipped.add(`${key} (${typeof value})`);
    }
}

// ---- 2. Slots: where values are shown in the markup -------------------------------------------

const isElement = (node: Node): node is Element => 'tagName' in node;

function* walk(node: Node, rootId: string): Generator<Node> {
    if (!('childNodes' in node)) {
        return;
    }

    for (const child of node.childNodes) {
        // A nested component belongs to its own instance.
        if (isElement(child) && child.attrs.some((attr) => attr.name === 'data-block-id' && attr.value !== rootId)) {
            continue;
        }

        yield child;
        yield* walk(child, rootId);
    }
}

function findRoot(node: Node, id: string): Element | null {
    if (isElement(node) && node.attrs.some((attr) => attr.name === 'data-block-id' && attr.value === id)) {
        return node;
    }

    if ('content' in node && node.content) {
        const inner = findRoot(node.content as unknown as Node, id);

        if (inner) {
            return inner;
        }
    }

    if ('childNodes' in node) {
        for (const child of node.childNodes) {
            const found = findRoot(child, id);

            if (found) {
                return found;
            }
        }
    }

    return null;
}

function collectSlots(root: Element, id: string): { slots: Slot[]; styles: Attribute[] } {
    const slots: Slot[] = [];
    const styles: Attribute[] = [];

    const visit = (el: Element): void => {
        for (const attr of el.attrs) {
            if (attr.name === 'style') {
                styles.push(attr);
            } else if (!IGNORED_ATTRIBUTES.has(attr.name) && normalize(attr.value)) {
                slots.push({ kind: 'attr', attr, norm: normalize(attr.value) });
            }
        }

        if (el.childNodes.length > 0 && !['script', 'style', 'noscript'].includes(el.tagName)) {
            slots.push({ kind: 'inner', el, norm: normalize(serialize(el)) });
        }
    };

    visit(root);

    for (const node of walk(root, id)) {
        if (isElement(node)) {
            visit(node);
        } else if (node.nodeName === '#text') {
            const parent = (node as TextNode).parentNode as Element | null;
            const norm = normalize((node as TextNode).value);

            if (norm && parent && !['script', 'style', 'noscript'].includes(parent.tagName)) {
                slots.push({ kind: 'text', node: node as TextNode, norm });
            }
        }
    }

    return { slots, styles };
}

// ---- 3. Claim and replace -----------------------------------------------------------------------

const compatible = (field: Field, slot: Slot): boolean => {
    switch (field.kind) {
        case 'html':
            return slot.kind === 'inner' && slot.norm === field.norm;
        case 'image':
            return slot.kind === 'attr' && slot.norm === `[[MKL_ASSET:${field.asset}]]`;
        default:
            return slot.kind !== 'inner' && slot.norm === field.norm;
    }
};

function replaceSlot(slot: Slot, field: Field): void {
    const mode = field.kind === 'html' ? 'html'
        : field.kind === 'textarea' ? 'area'
            : field.kind === 'color' ? 'raw'
                : field.kind === 'image' ? 'image' : 'text';

    const token = settingToken(field.id, mode, field.asset);

    if (slot.kind === 'attr') {
        slot.attr.value = token;
    } else if (slot.kind === 'text') {
        const original = slot.node.value;
        const lead = /^\s*/.exec(original)![0];
        const trail = /\s*$/.exec(original)![0];

        slot.node.value = `${lead}${token}${trail}`;
    } else {
        slot.el.childNodes.length = 0;
        slot.el.childNodes.push({ nodeName: '#text', value: token, parentNode: slot.el } as TextNode);
    }
}

/**
 * Turn the editable props of the components of a page into section settings.
 *
 * `html` is the localized body of the page (it still has `data-block-id`).
 */
export function extractSettings(
    html: string,
    instances: InstanceValues[],
    blocks: DiscoveredBlock[],
    context: LocalizeContext,
): ExtractedSettings {
    const fragment = parseFragment(html);
    const settings: SchemaSetting[] = [];
    const notes: string[] = [];

    for (const instance of instances) {
        const config = blocks.find((block) => block.componentName === instance.name)?.config;
        const root = findRoot(fragment as unknown as Node, instance.id);

        if (!config || !root) {
            continue;
        }

        const base = idPart(instance.id);
        const fields: Field[] = [];
        const skipped = new Set<string>();

        for (const [key, attribute] of Object.entries(config.attributes)) {
            if (key in instance.attributes) {
                collectFields(
                    instance.attributes[key],
                    attribute,
                    [key],
                    [attribute.label ?? humanize(key)],
                    base,
                    fields,
                    skipped,
                    context,
                );
            }
        }

        const { slots, styles } = collectSlots(root, instance.id);
        const claimed = new Set<Slot>();
        const used: Field[] = [];

        fields.forEach((field) => {
            const sameValue = fields.filter((other) => other.kind === field.kind && other.norm === field.norm);

            let matches = slots.filter((slot) => !claimed.has(slot) && compatible(field, slot));

            // Two props with the same text take one place each, in order (the places the
            // earlier ones took are already claimed); a single prop takes all of them.
            if (sameValue.length > 1) {
                matches = matches.slice(0, 1);
            }

            matches.forEach((slot) => {
                claimed.add(slot);
                replaceSlot(slot, field);
            });

            // A color or an image used inside a style="" attribute.
            const needle = field.kind === 'image' ? `[[MKL_ASSET:${field.asset}]]` : field.value;
            const mode = field.kind === 'image' ? 'image' : 'raw';
            let inStyle = false;

            if (field.kind === 'color' || field.kind === 'image') {
                for (const style of styles) {
                    if (style.value.toLowerCase().includes(needle.toLowerCase())) {
                        const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');

                        style.value = style.value.replace(pattern, settingToken(field.id, mode, field.asset));
                        inStyle = true;
                    }
                }
            }

            if (matches.length > 0 || inStyle) {
                used.push(field);
            }
        });

        const lost = fields.length - used.length;

        if (lost > 0) {
            skipped.add(`${lost} value(s) not found in the markup`);
        }

        if (skipped.size > 0) {
            notes.push(`${instance.id}: left as built: ${[...skipped].join(', ')}.`);
        }

        if (used.length > 0) {
            settings.push({ type: 'header', content: `${humanize(instance.name)} ${instance.id.replace(/^.*-/, '')}` });

            for (const field of used) {
                settings.push(toSetting(field));
            }
        }
    }

    return { html: serialize(fragment), settings, notes };
}

function toSetting(field: Field): SchemaSetting {
    const base = { id: field.id, label: field.label, ...(field.info ? { info: field.info } : {}) };

    switch (field.kind) {
        case 'image':
            return { type: 'image_picker', ...base };
        case 'color':
            return { type: 'color', ...base, default: field.value };
        case 'html':
            return { type: 'html', ...base, default: field.value };
        case 'textarea':
            return { type: 'textarea', ...base, default: field.value };
        default:
            return { type: 'text', ...base, default: field.value };
    }
}
