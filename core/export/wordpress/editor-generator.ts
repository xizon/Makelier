import {
    createElement,
    useState,
    useEffect,
    RawHTML,
} from '@wordpress/element';

import {
    InspectorControls,
    useBlockProps,
} from '@wordpress/block-editor';

import {
    registerBlockType,
} from '@wordpress/blocks';

import {
    PanelBody,
    TextControl,
    TextareaControl,
    ToggleControl,
    CheckboxControl,
    RadioControl,
    RangeControl,
    SelectControl,
    Button,
} from '@wordpress/components';

import type {
    BlockAttributeConfig,
    ArrayControlProps,
    AttributeValues,
    RenderAttributeControlOptions,
    ValueControlOptions,
    JsonControlProps,
    ObjectControlProps,
    BlockConfig,
    EditorBlockSettings
} from '../../utils/types.ts';

import {
    CONTROL_DEFAULTS,
    ColorControl,
    ImageControl,
    VideoControl,
    IconControl,
    humanizeLabel,
    isColorName,
    isImageName,
} from './editor-controls/field-controls.ts';

import {
    MiniHtmlEditor,
} from './editor-controls/html-editor.ts';

import { h } from 'preact';
import renderToString from 'preact-render-to-string';

import type { ComponentType } from 'preact';

import { DEFAULT_PREFIX } from '../../utils/const.ts';

/**
 * Render Template To String
 */
function renderTemplateToString(
    Template: ComponentType<any>,
    attributes: AttributeValues,
    config: BlockConfig,
): string {
    const childrenConfig = config?.attributes?.children;

    if (
        childrenConfig?.type !== 'html' ||
        typeof attributes.children !== 'string'
    ) {
        return renderToString(
            h(Template, attributes),
        );
    }

    const marker = 'MAKELIER_HTML_CHILDREN_MARKER';

    const html = renderToString(
        h(Template, {
            ...attributes,
            children: marker,
        }),
    );

    return html.replace(
        marker,
        attributes.children,
    );
}

function getTypes(config: BlockAttributeConfig): string[] {
    return Array.isArray(config.type)
        ? config.type
        : [config.type];
}

/**
 * Create a default value from an attribute config.
 */
function createDefaultValue(
    config: BlockAttributeConfig,
): unknown {
    const type = getTypes(config)[0];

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
                        createDefaultValue(propertyConfig),
                    ],
                ),
            );

        default:
            return null;
    }
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function stripTags(value: string): string {
    return value
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * One-line description of an array item, shown in its collapsed header.
 */
function summarizeItem(
    item: unknown,
    itemConfig: BlockAttributeConfig,
): string {
    let text = '';

    if (typeof item === 'string' || typeof item === 'number') {
        text = String(item);
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;

        const keys = itemConfig.properties
            ? Object.keys(itemConfig.properties)
            : Object.keys(record);

        for (const key of keys) {
            const candidate = record[key];

            if (typeof candidate === 'string' && stripTags(candidate)) {
                text = candidate;
                break;
            }
        }
    }

    text = stripTags(text);

    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}

/**
 * Items that fit on one line are edited inline; everything else
 * (objects, arrays, long text) gets a collapsible card.
 */
function isInlineItem(config: BlockAttributeConfig): boolean {
    const types = getTypes(config);

    // Sliders, radios and checkboxes need the room of a card.
    if (config.control) {
        return false;
    }

    if (config.enum?.length) {
        return true;
    }

    return types.length === 1 &&
        ['string', 'number', 'boolean'].includes(types[0]);
}

/**
 * Show a prop's `@help` text with its control: below a field, above an
 * array or object (so it reads as an introduction to the list).
 */
function withHelp(
    control: ReturnType<typeof createElement>,
    config: BlockAttributeConfig,
) {
    if (!config.help) {
        return control;
    }

    const help = createElement(
        'p',
        { className: DEFAULT_PREFIX + '-wp-help' },
        config.help,
    );

    const isComplex = ['array', 'object'].includes(getTypes(config)[0]);

    return createElement(
        'div',
        { className: DEFAULT_PREFIX + '-wp-helped' },
        ...(isComplex ? [help, control] : [control, help]),
    );
}

function wrapField(control: ReturnType<typeof createElement>) {
    return createElement(
        'div',
        { className: DEFAULT_PREFIX + '-wp-field' },
        control,
    );
}

/**
 * Optional attributes get a small "Reset" link next to their label.
 */
function wrapOptionalControl(
    control: ReturnType<typeof createElement>,
    config: BlockAttributeConfig,
    value: unknown,
    onChange: (value: unknown) => void,
) {
    if (!config.optional) {
        return control;
    }

    return createElement(
        'div',
        { className: DEFAULT_PREFIX + '-wp-optional' },
        control,
        value !== undefined
            ? createElement(
                Button,
                {
                    className: DEFAULT_PREFIX + '-wp-optional__reset',
                    variant: 'link',
                    onClick: () => onChange(undefined),
                },
                'Reset',
            )
            : null,
    );
}

/* ------------------------------------------------------------------ */
/* Array                                                               */
/* ------------------------------------------------------------------ */

function ArrayControl({
    label,
    config,
    value,
    onChange,
    context,
}: ArrayControlProps) {
    const items = Array.isArray(value) ? value : [];

    const itemConfig: BlockAttributeConfig = config.items ?? {
        type: 'string',
    };

    const inline = isInlineItem(itemConfig);

    const [openIndex, setOpenIndex] = useState<number | null>(null);

    function updateItem(index: number, nextValue: unknown) {
        const nextItems = [...items];

        nextItems[index] = nextValue;

        onChange(nextItems);
    }

    function removeItem(index: number) {
        onChange(items.filter((_, itemIndex) => itemIndex !== index));
        setOpenIndex(null);
    }

    function moveItem(index: number, direction: -1 | 1) {
        const target = index + direction;

        if (target < 0 || target >= items.length) {
            return;
        }

        const nextItems = [...items];

        [nextItems[index], nextItems[target]] =
            [nextItems[target], nextItems[index]];

        onChange(nextItems);

        // Keep the same card open after it moved.
        setOpenIndex((current: number | null) => {
            if (current === index) return target;
            if (current === target) return index;
            return current;
        });
    }

    function addItem() {
        onChange([...items, createDefaultValue(itemConfig)]);

        if (!inline) {
            setOpenIndex(items.length);
        }
    }

    function actionButton(
        text: string,
        title: string,
        onClick: () => void,
        disabled = false,
        destructive = false,
    ) {
        return createElement(
            Button,
            {
                className: `${DEFAULT_PREFIX}-wp-array-item__action${destructive ? ' is-destructive' : ''}`,
                size: 'compact',
                label: title,
                disabled,
                onClick,
            },
            text,
        );
    }

    function renderActions(index: number) {
        return [
            actionButton(
                '↑',
                'Move up',
                () => moveItem(index, -1),
                index === 0,
            ),
            actionButton(
                '↓',
                'Move down',
                () => moveItem(index, 1),
                index === items.length - 1,
            ),
            actionButton(
                '✕',
                'Remove',
                () => removeItem(index),
                false,
                true,
            ),
        ];
    }

    function renderItem(item: unknown, index: number) {
        // Short values: one row with the field and its actions.
        if (inline) {
            return createElement(
                'div',
                {
                    key: index,
                    className: DEFAULT_PREFIX + '-wp-array-row',
                },
                renderValueControl({
                    name: `item-${index}`,
                    label: `Item ${index + 1}`,
                    hideLabel: true,
                    config: itemConfig,
                    value: item,
                    onChange: (next) => updateItem(index, next),
                    context: 'item',
                }),
                ...renderActions(index),
            );
        }

        const open = openIndex === index;
        const summary = summarizeItem(item, itemConfig);

        return createElement(
            'div',
            {
                key: index,
                className: `${DEFAULT_PREFIX}-wp-array-item${open ? ' is-open' : ''}`,
            },
            createElement(
                'div',
                { className: DEFAULT_PREFIX + '-wp-array-item__header' },
                createElement(
                    Button,
                    {
                        className: DEFAULT_PREFIX + '-wp-array-item__toggle',
                        'aria-expanded': open,
                        onClick: () => setOpenIndex(open ? null : index),
                    },
                    createElement(
                        'span',
                        { className: DEFAULT_PREFIX + '-wp-array-item__caret' },
                        open ? '▾' : '▸',
                    ),
                    createElement(
                        'span',
                        { className: DEFAULT_PREFIX + '-wp-array-item__index' },
                        String(index + 1),
                    ),
                    createElement(
                        'span',
                        { className: DEFAULT_PREFIX + '-wp-array-item__summary' },
                        summary || `Item ${index + 1}`,
                    ),
                ),
                ...renderActions(index),
            ),
            open
                ? createElement(
                    'div',
                    { className: DEFAULT_PREFIX + '-wp-array-item__body' },
                    renderValueControl({
                        name: `item-${index}`,
                        label: `Item ${index + 1}`,
                        config: itemConfig,
                        value: item,
                        onChange: (next) => updateItem(index, next),
                        context: 'item',
                    }),
                )
                : null,
        );
    }

    return createElement(
        'div',
        { className:  `${DEFAULT_PREFIX}-wp-field ${DEFAULT_PREFIX}-wp-array` },
        context === 'panel'
            ? null
            : createElement(
                'div',
                { className: DEFAULT_PREFIX + '-wp-array__title' },
                label,
                createElement(
                    'span',
                    { className: DEFAULT_PREFIX + '-wp-array__count' },
                    String(items.length),
                ),
            ),
        items.length === 0
            ? createElement(
                'p',
                { className: DEFAULT_PREFIX + '-wp-array__empty' },
                'No items yet.',
            )
            : null,
        ...items.map(renderItem),
        createElement(
            Button,
            {
                className: DEFAULT_PREFIX + '-wp-array__add',
                variant: 'secondary',
                onClick: addItem,
            },
            '+ Add item',
        ),
    );
}

/* ------------------------------------------------------------------ */
/* Object                                                              */
/* ------------------------------------------------------------------ */

function ObjectControl({
    label,
    config,
    value,
    onChange,
    context,
}: ObjectControlProps) {
    const objectValue = (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value)
    )
        ? value as Record<string, unknown>
        : {};

    const properties = config.properties ?? {};

    // Inside a panel or an array card the surrounding UI already
    // provides the title and the border.
    const flat = context === 'panel' || context === 'item';

    return createElement(
        'div',
        {
            className: `${DEFAULT_PREFIX}-wp-field ${DEFAULT_PREFIX}-wp-object${flat ? ' is-flat' : ''}`,
        },
        flat
            ? null
            : createElement(
                'div',
                { className: DEFAULT_PREFIX + '-wp-object__title' },
                label,
            ),
        ...Object.entries(properties).map(([key, propertyConfig]) => {
            return renderValueControl({
                name: key,
                config: propertyConfig,
                value: objectValue[key],
                onChange: (next) => {
                    onChange({
                        ...objectValue,
                        [key]: next,
                    });
                },
                context: 'field',
            });
        }),
    );
}

/* ------------------------------------------------------------------ */
/* JSON                                                                */
/* ------------------------------------------------------------------ */

/**
 * Render a JSON editor with local draft state.
 */
function JsonControl({
    label,
    value,
    onChange,
}: JsonControlProps) {
    const serializedValue = JSON.stringify(
        value ?? null,
        null,
        4,
    );

    const [draft, setDraft] = useState(serializedValue);
    const [invalid, setInvalid] = useState(false);

    // Sync the editor when the external attribute changes.
    useEffect(() => {
        setDraft(serializedValue);
        setInvalid(false);
    }, [serializedValue]);

    function handleChange(nextValue: string) {
        setDraft(nextValue);

        try {
            onChange(JSON.parse(nextValue));
            setInvalid(false);
        } catch {
            // Keep the draft while the JSON is invalid.
            setInvalid(true);
        }
    }

    return wrapField(
        createElement(TextareaControl, {
            className: DEFAULT_PREFIX + '-wp-json',
            label: `${label} (JSON)`,
            value: draft,
            rows: 8,
            spellCheck: false,
            help: invalid ? 'Invalid JSON: changes are not applied yet.' : undefined,
            onChange: handleChange,
            __nextHasNoMarginBottom: true,
        }),
    );
}

/* ------------------------------------------------------------------ */
/* Generic control                                                     */
/* ------------------------------------------------------------------ */

/**
 * Render the right Gutenberg control for a value described by `config`.
 */
function renderValueControl({
    name,
    label: labelOverride,
    hideLabel = false,
    config,
    value,
    onChange,
    context = 'field',
}: ValueControlOptions) {
    // `@label` replaces the label made from the prop name.
    const label = labelOverride ?? config.label ?? (
        name === 'children' && getTypes(config).includes('html')
            ? 'Content'
            : humanizeLabel(name)
    );

    const types = getTypes(config);

    // Optional "Reset" would overlap a hidden label; so would help text.
    const wrap = (control: ReturnType<typeof createElement>) => {
        return hideLabel
            ? control
            : withHelp(
                wrapOptionalControl(control, config, value, onChange),
                config,
            );
    };

    // Enum
    // =========================
    if (config.enum?.length) {
        const options = config.enum;

        if (config.control === 'radio') {
            return wrap(wrapField(
                createElement(RadioControl, {
                    label,
                    hideLabelFromVision: hideLabel,
                    selected: value === undefined ? '' : String(value),
                    options: options.map((item) => ({
                        label: String(item),
                        value: String(item),
                    })),
                    onChange: (nextValue: string) => {
                        onChange(
                            options.find(
                                (item) => String(item) === nextValue,
                            ),
                        );
                    },
                    __nextHasNoMarginBottom: true,
                }),
            ));
        }

        return wrap(wrapField(
            createElement(SelectControl, {
                label,
                hideLabelFromVision: hideLabel,
                value: value === undefined ? '' : String(value),
                options: [
                    {
                        label: 'Select an option',
                        value: '',
                    },
                    ...options.map((item) => ({
                        label: String(item),
                        value: String(item),
                    })),
                ],
                onChange: (nextValue: string) => {
                    onChange(
                        options.find((item) => String(item) === nextValue),
                    );
                },
                ...CONTROL_DEFAULTS,
            }),
        ));
    }

    // Union types (e.g. string | number) can only be edited as JSON.
    // =========================
    if (
        types.length > 1 &&
        types.some((type) => ['string', 'number', 'boolean'].includes(type))
    ) {
        return wrap(createElement(JsonControl, {
            label,
            value,
            onChange,
        }));
    }

    // Controls selected explicitly with `@control image|video|icon|color`
    // =========================
    if (types.includes('image')) {
        return wrap(createElement(ImageControl, {
            label,
            value: typeof value === 'string' ? value : '',
            onChange,
        }));
    }

    if (types.includes('video')) {
        return wrap(createElement(VideoControl, {
            label,
            value: typeof value === 'string' ? value : '',
            onChange,
        }));
    }

    if (types.includes('icon')) {
        return wrap(createElement(IconControl, {
            label,
            value: typeof value === 'string' ? value : '',
            onChange,
        }));
    }

    if (types.includes('color')) {
        return wrap(createElement(ColorControl, {
            label,
            value: typeof value === 'string' ? value : '',
            onChange,
        }));
    }

    // String
    // =========================
    if (types.includes('string')) {
        const text = typeof value === 'string' ? value : '';

        // Name-based guess, kept for components that carry no
        // `@control` tag (`@control string` switches it off).
        if (!config.plain && isImageName(name)) {
            return wrap(createElement(ImageControl, {
                label,
                value: text,
                onChange,
            }));
        }

        if (!config.plain && isColorName(name)) {
            return wrap(createElement(ColorControl, {
                label,
                value: text,
                onChange,
            }));
        }

        return wrap(wrapField(
            createElement(TextControl, {
                label,
                hideLabelFromVision: hideLabel,
                value: text,
                onChange,
                ...CONTROL_DEFAULTS,
            }),
        ));
    }

    // HTML: mini editor
    // =========================
    if (types.includes('html')) {
        return wrap(createElement(MiniHtmlEditor, {
            label,
            value: typeof value === 'string' ? value : '',
            onChange,
        }));
    }

    // Textarea
    // =========================
    if (types.includes('textarea')) {
        return wrap(wrapField(
            createElement(TextareaControl, {
                label,
                hideLabelFromVision: hideLabel,
                value: typeof value === 'string' ? value : '',
                rows: 4,
                onChange,
                __nextHasNoMarginBottom: true,
            }),
        ));
    }

    // Number
    // =========================
    if (types.includes('number')) {
        const { min, max, step } = config;

        // Slider (`@control range min= max= step=`)
        if (config.control === 'range' && min !== undefined && max !== undefined) {
            return wrap(wrapField(
                createElement(RangeControl, {
                    label,
                    hideLabelFromVision: hideLabel,
                    value: typeof value === 'number' ? value : undefined,
                    min,
                    max,
                    step,
                    withInputField: true,
                    onChange: (nextValue?: number) => onChange(nextValue),
                    ...CONTROL_DEFAULTS,
                }),
            ));
        }

        // Number field; `@control number min= max= step=` adds bounds.
        const clamp = (input: number) => Math.min(
            max ?? Infinity,
            Math.max(min ?? -Infinity, input),
        );

        return wrap(wrapField(
            createElement(TextControl, {
                label,
                hideLabelFromVision: hideLabel,
                type: 'number',
                min,
                max,
                step,
                value: typeof value === 'number' ? String(value) : '',
                onChange: (nextValue: string) => {
                    onChange(
                        nextValue.trim() === ''
                            ? undefined
                            : Number(nextValue),
                    );
                },
                // Clamp once typing is done, not on every keystroke.
                onBlur: () => {
                    if (typeof value === 'number' && clamp(value) !== value) {
                        onChange(clamp(value));
                    }
                },
                ...CONTROL_DEFAULTS,
            }),
        ));
    }

    // Boolean
    // =========================
    if (types.includes('boolean')) {
        if (config.control === 'checkbox') {
            return wrap(wrapField(
                createElement(CheckboxControl, {
                    label,
                    checked: Boolean(value),
                    onChange,
                    __nextHasNoMarginBottom: true,
                }),
            ));
        }

        return wrap(wrapField(
            createElement(ToggleControl, {
                label,
                checked: Boolean(value),
                onChange,
                __nextHasNoMarginBottom: true,
            }),
        ));
    }

    // Object / Array: recursive controls
    // =========================
    if (types.includes('object')) {
        return wrap(createElement(ObjectControl, {
            label,
            config,
            value,
            onChange: onChange as (value: Record<string, unknown>) => void,
            context,
        }));
    }

    if (types.includes('array')) {
        return wrap(createElement(ArrayControl, {
            label,
            config,
            value,
            onChange: onChange as (value: unknown[]) => void,
            context,
        }));
    }

    return null;
}

/**
 * Render a Gutenberg control for one block attribute.
 */
export function renderAttributeControl({
    name,
    config,
    attributes,
    setAttributes,
}: RenderAttributeControlOptions) {
    return renderValueControl({
        name,
        config,
        value: attributes[name],
        onChange: (next) => {
            setAttributes({
                [name]: next,
            });
        },
    });
}

/* ------------------------------------------------------------------ */
/* Sidebar layout                                                      */
/* ------------------------------------------------------------------ */

type AttributeGroup = 'content' | 'settings' | 'advanced' | 'complex';

/**
 * Decide which sidebar panel an attribute belongs to.
 */
function getAttributeGroup(config: BlockAttributeConfig): AttributeGroup {
    const types = getTypes(config);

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
        ['string', 'textarea', 'html', 'image', 'video', 'icon', 'color']
            .includes(types[0])
    ) {
        return 'content';
    }

    return 'settings';
}

function renderInspector(
    config: BlockConfig,
    attributes: AttributeValues,
    setAttributes: (attributes: AttributeValues) => void,
) {
    const groups: Record<AttributeGroup, [string, BlockAttributeConfig][]> = {
        content: [],
        settings: [],
        advanced: [],
        complex: [],
    };

    for (const entry of Object.entries(config.attributes)) {
        groups[getAttributeGroup(entry[1])].push(entry);
    }

    const renderEntry = (
        [name, attributeConfig]: [string, BlockAttributeConfig],
        context: 'field' | 'panel' = 'field',
    ) => {
        return renderValueControl({
            name,
            config: attributeConfig,
            value: attributes[name],
            onChange: (next) => setAttributes({ [name]: next }),
            context,
        });
    };

    const panels: ReturnType<typeof createElement>[] = [];

    if (groups.content.length) {
        panels.push(createElement(
            PanelBody,
            {
                key: 'content',
                title: 'Content',
                initialOpen: true,
                className: DEFAULT_PREFIX + '-wp-panel',
            },
            ...groups.content.map((entry) => renderEntry(entry)),
        ));
    }

    if (groups.settings.length) {
        panels.push(createElement(
            PanelBody,
            {
                key: 'settings',
                title: 'Settings',
                initialOpen: true,
                className: DEFAULT_PREFIX + '-wp-panel',
            },
            ...groups.settings.map((entry) => renderEntry(entry)),
        ));
    }

    // Arrays and objects get their own, initially collapsed, panel.
    const openFirstComplex = panels.length === 0;

    groups.complex.forEach((entry, index) => {
        const [name, entryConfig] = entry;
        const value = attributes[name];

        const count = Array.isArray(value)
            ? ` (${value.length})`
            : '';

        panels.push(createElement(
            PanelBody,
            {
                key: `complex-${name}`,
                title: `${entryConfig.label ?? humanizeLabel(name)}${count}`,
                initialOpen: openFirstComplex && index === 0,
                className: DEFAULT_PREFIX + '-wp-panel',
            },
            renderEntry(entry, 'panel'),
        ));
    });

    if (groups.advanced.length) {
        panels.push(createElement(
            PanelBody,
            {
                key: 'advanced',
                title: 'Advanced',
                initialOpen: false,
                className: DEFAULT_PREFIX + '-wp-panel',
            },
            ...groups.advanced.map((entry) => renderEntry(entry)),
        ));
    }

    return createElement(
        InspectorControls,
        null,
        ...panels,
    );
}

/**
 * Create the Gutenberg edit component for a block.
 */
export function createBlockEdit(
    config: BlockConfig,
    Template: ComponentType<any>,
) {
    return function Edit({
        attributes,
        setAttributes,
    }: {
        attributes: AttributeValues;
        setAttributes: (attributes: AttributeValues) => void;
    }) {
        const blockProps = useBlockProps();

        const html = renderTemplateToString(
            Template,
            attributes,
            config,
        );

        return createElement(
            'div',
            blockProps,
            createElement(
                RawHTML,
                null,
                html,
            ),
            renderInspector(config, attributes, setAttributes),
        );
    };
}


/**
 * Create the Gutenberg save component for a block.
 */
export function createBlockSave(
    config: BlockConfig,
    Template: ComponentType<any>,
) {
    return function Save({
        attributes,
    }: {
        attributes: AttributeValues;
    }) {
        const blockProps = useBlockProps.save();

        const html = renderTemplateToString(
            Template,
            attributes,
            config,
        );

        const className = blockProps.className || '';

        return createElement(
            RawHTML,
            null,
            `<div class="${className}">${html}</div>`,
        );
    };
}

/**
 * Register a Gutenberg block.
 */
export function registerEditorBlock(
    name: string,
    config: BlockConfig,
    Template: ComponentType<any>,
) {
    const settings: EditorBlockSettings = {
        title: name,
        category: 'widgets',
        attributes: {},
        edit: createBlockEdit(config, Template),
        save: createBlockSave(config, Template),
    };

    registerBlockType(name, settings);
}

