import type {
    DiscoveredBlock,
} from '../shared/block-editor/ed-types.ts';

import {
    createDefaultAttributeValue,
} from '../shared/block-editor/attribute-schema.ts';

import type {
    AttributeValues,
} from '../../utils/types.ts';

import {
    humanizeLabel,
} from '../shared/block-editor/attribute-utils.ts';

/**
 * A Block definition available to the HTML Editor.
 */
export interface EditorBlockDefinition {
    name: string;
    title: string;
    manifest: DiscoveredBlock['manifest'];
    config: DiscoveredBlock['config'];
}

/**
 * A Block instance used on a page.
 */
export interface EditorBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;

    /**
     * Props that are not editable attributes (JSX children, slides, ...),
     * stored as pre-rendered HTML so a single Block can be re-rendered
     * in the Editor without losing them.
     */
    slots?: Record<string, unknown>;
}

/**
 * An editable page.
 */
export interface EditorPage {
    path: string;
    blocks: EditorBlockInstance[];
}

/**
 * The complete Editor project.
 */
export interface EditorProject {
    version: number;
    blocks: EditorBlockDefinition[];
    pages: EditorPage[];
}

/**
 * Create default attributes for a Block.
 */
export function createBlockAttributes(
    block: DiscoveredBlock,
): AttributeValues {
    const attributes: AttributeValues = {};

    for (const [name, config] of Object.entries(
        block.config.attributes ?? {},
    )) {
        attributes[name] = createDefaultAttributeValue(config);
    }

    return attributes;
}

/**
 * Create a Block instance.
 */
export function createBlockInstance(
    block: DiscoveredBlock,
    id: string,
    attributes?: AttributeValues,
): EditorBlockInstance {
    return {
        id,
        name: block.componentName,
        attributes: {
            ...createBlockAttributes(block),
            ...attributes,
        },
    };
}

/**
 * Create the complete HTML Editor project.
 */
export function createEditorProject(
    blocks: DiscoveredBlock[],
    pages: EditorPage[],
): EditorProject {
    return {
        version: 1,

        blocks: blocks.map((block) => ({
            name: block.componentName,
            title: humanizeLabel(block.componentName),
            manifest: block.manifest,
            config: block.config,
        })),

        pages,
    };
}