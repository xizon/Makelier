
import {
    createDefaultAttributeValue,
} from '../shared/block-editor/attribute-schema.ts';

import type {
    AttributeValues,
    DiscoveredBlock,
    EditorBlockInstance,
    EditorPage,
    EditorProject,
} from '../../utils/types.ts';

import {
    humanizeLabel,
} from '../shared/block-editor/attribute-utils.ts';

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