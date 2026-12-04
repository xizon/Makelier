import { describe, expect, it } from 'vitest';

import { annotateUiKind, resolveUiKind } from '../../../core/export/wp-theme/ui-kind.ts';

describe('resolveUiKind', () => {
    const cases: [string, Record<string, unknown>, string][] = [
        ['title', { type: 'string' }, 'text'],
        ['body', { type: 'textarea' }, 'textarea'],
        ['children', { type: 'html' }, 'html'],
        ['count', { type: 'number' }, 'number'],
        ['count', { type: 'number', control: 'range' }, 'range'],
        ['enabled', { type: 'boolean' }, 'checkbox'],
        ['layout', { type: 'string', enum: ['a', 'b'] }, 'select'],
        ['layout', { type: 'string', enum: ['a', 'b'], control: 'radio' }, 'radio'],
        ['brandColor', { type: 'string' }, 'color'],
        ['brandColor', { type: 'string', plain: true }, 'text'],
        ['accent', { type: 'color' }, 'color'],
        ['heroImage', { type: 'string' }, 'image'],
        ['heroImage', { type: 'string', plain: true }, 'text'],
        ['clip', { type: 'video' }, 'video'],
        ['mark', { type: 'icon' }, 'icon'],
        ['items', { type: 'array' }, 'array'],
        ['meta', { type: 'object' }, 'object'],
        ['mixed', { type: ['string', 'number'] }, 'text'],
    ];

    it.each(cases)('%s %j -> %s', (name, config, expected) => {
        expect(resolveUiKind(name, config as never)).toBe(expected);
    });
});

describe('annotateUiKind', () => {
    it('annotates nested properties and items, without touching the input', () => {
        const input = {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    label: { type: 'string' },
                    photo: { type: 'string' },
                },
            },
        } as never;

        const copy = JSON.stringify(input);
        const result = annotateUiKind('slides', input) as any;

        expect(result.ui).toBe('array');
        expect(result.items.ui).toBe('object');
        expect(result.items.properties.label.ui).toBe('text');
        expect(result.items.properties.photo.ui).toBe('image');
        expect(JSON.stringify(input)).toBe(copy);
    });

    it('does not guess image / color for array item names', () => {
        const result = annotateUiKind('images', {
            type: 'array',
            items: { type: 'string' },
        } as never) as any;

        // The HTML Editor names items "<label>-<index>", which matches neither.
        expect(result.items.ui).toBe('text');
    });
});