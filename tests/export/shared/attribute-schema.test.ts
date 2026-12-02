import { describe, expect, it } from 'vitest';

import {
    createDefaultAttributeValue,
} from '../../../core/export/shared/block-editor/attribute-schema.ts';

describe('createDefaultAttributeValue', () => {
    it('prefers the schema default over the type default', () => {
        expect(
            createDefaultAttributeValue({ type: 'boolean', default: true }),
        ).toBe(true);
        expect(
            createDefaultAttributeValue({ type: 'string', default: 'Hi' }),
        ).toBe('Hi');
    });

    it('returns a copy, so editing it cannot change the Block config', () => {
        const config = {
            type: 'array',
            default: [{ title: 'a' }],
        } as never;

        const value = createDefaultAttributeValue(config) as {
            title: string;
        }[];

        value[0].title = 'changed';
        value.push({ title: 'b' });

        expect((config as { default: unknown }).default).toEqual([
            { title: 'a' },
        ]);
    });
});
