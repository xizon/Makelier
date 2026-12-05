
import fs from 'node:fs';
import path from 'node:path';

import type {
    BlockAttributeConfig,
    WordPressBlockMetadata
} from '../../utils/types.ts';

import {
    GENERATED_META,
    PLUGIN_BLOCK_TITLE_PREFIX
} from '../../utils/const.ts';


/**
 * Editor-only types that WordPress stores as a plain string.
 */
const STRING_BASED_TYPES = ['textarea', 'html', 'image', 'video', 'icon', 'color'];

/**
 * Convert attribute configuration
 * into a WordPress-compatible attribute definition.
 */
function convertAttributeConfig(
    config: BlockAttributeConfig,
) {
    const type = Array.isArray(config.type)
        ? 'string'
        : STRING_BASED_TYPES.includes(config.type)
            ? 'string'
            : config.type;

    const defaultValue = config.default !== undefined
        ? config.default
        : type === 'array'
            ? []
            : undefined;

    return {
        type,

        ...(config.enum && {
            enum: config.enum,
        }),

        ...(defaultValue !== undefined && {
            default: defaultValue,
        }),
    };
}

/**
 * Convert attributes into WordPress attributes.
 */
function convertAttributes(
    attributes: Record<string, BlockAttributeConfig>,
) {
    return Object.fromEntries(
        Object.entries(attributes).map(([name, config]) => [
            name,
            convertAttributeConfig(config),
        ]),
    );
}

/**
 * Generate a formatted WordPress block.json string.
 */
export function generateBlockJson(
    metadata: WordPressBlockMetadata,
    attributes: Record<string, BlockAttributeConfig>,
    titlePrefix: string = PLUGIN_BLOCK_TITLE_PREFIX,
): string {
    const {
        _meta: _ignoredMeta,
        attributes: _ignoredAttributes,
        ...blockMetadata
    } = metadata;

    const blockJson = {
        _meta: GENERATED_META,

        ...blockMetadata,
        title: `${titlePrefix}${metadata.title}`,

        attributes: convertAttributes(attributes),
    };

    return `${JSON.stringify(blockJson, null, 4)}\n`;
}

/**
 * Write a generated WordPress block.json file.
 */
export function writeBlockJson(
    metadata: WordPressBlockMetadata,
    attributes: Record<string, BlockAttributeConfig>,
    outputPath: string,
    titlePrefix: string = PLUGIN_BLOCK_TITLE_PREFIX,
): void {
    const outputDir = path.dirname(outputPath);

    fs.mkdirSync(outputDir, {
        recursive: true,
    });

    fs.writeFileSync(
        outputPath,
        generateBlockJson(metadata, attributes, titlePrefix),
        'utf8',
    );
}
