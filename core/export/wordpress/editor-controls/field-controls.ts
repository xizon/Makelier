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
    ColorPalette,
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
 * CSS color field: free text (hex, rgb(), var(--x) ...) plus a color picker.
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
        createElement(ColorPalette, {
            colors: [],
            value: value || undefined,
            enableAlpha: true,
            clearable: true,
            onChange: (next?: string) => onChange(next ?? ''),
        }),
    );
}
