import {
    createElement,
} from '@wordpress/element';

import {
    MediaUpload,
    MediaUploadCheck,
} from '@wordpress/block-editor';

import {
    BaseControl,
    Button,
    ColorPicker,
    Dropdown,
    TextControl,
} from '@wordpress/components';

import { DEFAULT_PREFIX } from '../../../utils/const.ts';

/**
 * Props that opt in to the current WordPress component styling
 * (no extra bottom margin, 40px default control height).
 * Older WordPress versions simply ignore them.
 */
export const CONTROL_DEFAULTS = {
    __nextHasNoMarginBottom: true,
    __next40pxDefaultSize: true,
} as const;

/**
 * "heroTitle" -> "Hero Title", "cta_label" -> "Cta Label"
 */
export function humanizeLabel(name: string): string {
    const label = name
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Attribute names that most likely hold an image URL.
 *
 * Only a hint: the text field stays available, so a false positive
 * just adds an extra "Select image" button.
 */
export function isImageName(name: string): boolean {
    return /(image|img|photo|picture|thumbnail|poster|avatar|src)$/i
        .test(name);
}

/**
 * Attribute names that most likely hold a CSS color.
 */
export function isColorName(name: string): boolean {
    return /colou?r$/i.test(name);
}

/* ------------------------------------------------------------------ */

export interface StringFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
}

/**
 * Image URL field with preview and Media Library picker.
 */
export function ImageControl({
    label,
    value,
    onChange,
}: StringFieldProps) {
    return createElement(
        BaseControl,
        {
            label,
            className: DEFAULT_PREFIX + '-wp-field',
            __nextHasNoMarginBottom: true,
        },
        value
            ? createElement('img', {
                className: DEFAULT_PREFIX + '-wp-image__preview',
                src: value,
                alt: '',
            })
            : null,
        createElement(TextControl, {
            label,
            hideLabelFromVision: true,
            placeholder: 'https://…',
            value,
            onChange,
            ...CONTROL_DEFAULTS,
        }),
        createElement(
            'div',
            { className: DEFAULT_PREFIX + '-wp-image__actions' },
            createElement(
                MediaUploadCheck,
                null,
                createElement(MediaUpload, {
                    allowedTypes: ['image'],
                    onSelect: (media: { url?: string }) => {
                        if (media?.url) {
                            onChange(media.url);
                        }
                    },
                    render: ({ open }: { open: () => void }) => {
                        return createElement(
                            Button,
                            {
                                variant: 'secondary',
                                size: 'compact',
                                onClick: open,
                            },
                            value ? 'Replace image' : 'Select image',
                        );
                    },
                }),
            ),
            value
                ? createElement(
                    Button,
                    {
                        variant: 'tertiary',
                        size: 'compact',
                        isDestructive: true,
                        onClick: () => onChange(''),
                    },
                    'Remove',
                )
                : null,
        ),
    );
}

/**
 * Only values the picker can parse are passed to it; anything else
 * (`var(--accent)`, `currentColor` ...) leaves the picker on its default.
 */
function toPickerColor(value: string): string | undefined {
    return /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\(.*\))$/i.test(value.trim())
        ? value.trim()
        : undefined;
}

/**
 * CSS color field: a round swatch that opens the color picker, a text
 * field for anything the picker cannot express (`var(--x)`, rgb() ...)
 * and a clear button.
 */
export function ColorControl({
    label,
    value,
    onChange,
}: StringFieldProps) {
    return createElement(
        BaseControl,
        {
            label,
            className: DEFAULT_PREFIX + '-wp-field',
            __nextHasNoMarginBottom: true,
        },
        createElement(
            'div',
            { className: DEFAULT_PREFIX + '-wp-color' },
            createElement(Dropdown, {
                popoverProps: { placement: 'bottom-start' },
                renderToggle: ({
                    isOpen,
                    onToggle,
                }: {
                    isOpen: boolean;
                    onToggle: () => void;
                }) => createElement(
                    'button',
                    {
                        type: 'button',
                        className: DEFAULT_PREFIX + '-wp-color__swatch'
                            + (value ? '' : ' is-empty'),
                        'aria-label': 'Pick color',
                        'aria-expanded': isOpen,
                        onClick: onToggle,
                    },
                    createElement('span', {
                        className: DEFAULT_PREFIX + '-wp-color__fill',
                        style: value ? { backgroundColor: value } : undefined,
                    }),
                ),
                renderContent: () => createElement(ColorPicker, {
                    color: toPickerColor(value),
                    enableAlpha: true,
                    onChange: (next: string) => onChange(next),
                }),
            }),
            createElement(
                'div',
                { className: DEFAULT_PREFIX + '-wp-color__input' },
                createElement(TextControl, {
                    label,
                    hideLabelFromVision: true,
                    placeholder: '#000000',
                    value,
                    onChange,
                    ...CONTROL_DEFAULTS,
                }),
            ),
            value
                ? createElement(
                    Button,
                    {
                        className: DEFAULT_PREFIX + '-wp-color__clear',
                        size: 'compact',
                        label: 'Clear color',
                        onClick: () => onChange(''),
                    },
                    '✕',
                )
                : null,
        ),
    );
}
