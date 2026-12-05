import type {
    BlockAttributeConfig,
    ThemeUiKind,
} from '../../core/utils/types.ts';

import {
    getAttributeTypes,
} from '../../core/block-editor/attribute-schema.ts';

import {
    isColorName,
    isImageName,
} from '../../core/block-editor/attribute-utils.ts';

/**
 * Decide which control an attribute gets.
 *
 * The branches follow the HTML Editor's `AttributeControl` one by one, so
 * the same Block shows the same kind of field in both editors.
 */
export function resolveUiKind(
    name: string,
    config: BlockAttributeConfig,
): ThemeUiKind {
    const type = getAttributeTypes(config)[0] ?? 'string';

    if (type === 'object') {
        return 'object';
    }

    if (type === 'array') {
        return 'array';
    }

    if (config.enum?.length) {
        return config.control === 'radio' ? 'radio' : 'select';
    }

    if (type === 'boolean' || config.control === 'checkbox') {
        return 'checkbox';
    }

    if (type === 'number') {
        return config.control === 'range' ? 'range' : 'number';
    }

    if (type === 'textarea') {
        return 'textarea';
    }

    if (type === 'html') {
        return 'html';
    }

    if (type === 'color' || (!config.plain && isColorName(name))) {
        return 'color';
    }

    if (type === 'image' || type === 'video' || type === 'icon') {
        return type;
    }

    if (!config.plain && isImageName(name)) {
        return 'image';
    }

    return 'text';
}

/**
 * Return a copy of an attribute config in which every attribute
 * (and every nested property / array item) carries its `ui` kind.
 *
 * Nested names follow the HTML Editor: object properties use their own
 * name, array items use "<label>-<index>", which never looks like an
 * image or a color.
 */
export function annotateUiKind(
    name: string,
    config: BlockAttributeConfig,
): BlockAttributeConfig & { ui: ThemeUiKind } {
    const copy: BlockAttributeConfig & { ui: ThemeUiKind } = {
        ...structuredClone(config),
        ui: resolveUiKind(name, config),
    };

    if (config.properties) {
        copy.properties = Object.fromEntries(
            Object.entries(config.properties).map(
                ([key, property]) => [key, annotateUiKind(key, property)],
            ),
        );
    }

    if (config.items) {
        copy.items = annotateUiKind(`${name}-0`, config.items);
    }

    return copy;
}
