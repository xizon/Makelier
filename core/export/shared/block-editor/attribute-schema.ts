
import type {
    BlockAttributeConfig,
    AttributeGroup
} from '../../../utils/types.ts';

/**
 * Get the supported types of a block attribute.
 */
export function getAttributeTypes(
    config: BlockAttributeConfig,
): string[] {
    return Array.isArray(config.type)
        ? config.type
        : [config.type];
}

/**
 * Create a default value from an attribute config.
 */
export function createDefaultAttributeValue(
    config: BlockAttributeConfig,
): unknown {

    if (config.default !== undefined) {
        return config.default;
    }

    const type = getAttributeTypes(config)[0];

    switch (type) {
        case 'string':
        case 'textarea':
        case 'html':
        case 'image':
        case 'video':
        case 'icon':
        case 'color':
            return '';

        case 'number':
            return config.min ?? 0;

        case 'boolean':
            return false;

        case 'array':
            return [];

        case 'object':
            // Seed known properties so that every control has a value.
            return Object.fromEntries(
                Object.entries(config.properties ?? {}).map(
                    ([key, propertyConfig]) => [
                        key,
                        createDefaultAttributeValue(propertyConfig),
                    ],
                ),
            );

        default:
            return null;
    }
}





/**
 * Determine which editor group an attribute belongs to.
 */
export function getAttributeGroup(
    config: BlockAttributeConfig,
): AttributeGroup {
    const types = getAttributeTypes(config);

    if (config.enum?.length) {
        return 'settings';
    }

    if (types.length > 1) {
        return 'advanced';
    }

    if (types[0] === 'array' || types[0] === 'object') {
        return 'complex';
    }

    if (
        [
            'string',
            'textarea',
            'html',
            'image',
            'video',
            'icon',
            'color',
        ].includes(types[0])
    ) {
        return 'content';
    }

    return 'settings';
}
