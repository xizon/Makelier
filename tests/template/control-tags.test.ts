
/*
`@control` tags that take parameters or apply to non-string props:
number, range, radio, checkbox and video.

npx vitest run tests/template/control-tags.test.ts
*/

import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';

import { analyzeBlockConfig } from '../../core/engines/template/block-config-analyzer.ts';

function analyze(props: string) {
    const warnings: string[] = [];

    const project = new Project({
        useInMemoryFileSystem: true,
        compilerOptions: {
            strict: true,
            jsx: 4,
        },
    });

    const sourceFile = project.createSourceFile(
        '/template.tsx',
        `
            export interface Props {
                ${props}
            }

            export function Template(props: Props) {
                return <div />;
            }
        `,
    );

    const result = analyzeBlockConfig(
        sourceFile,
        'test-component',
        (message) => warnings.push(message),
    );

    return { attributes: result.attributes, warnings };
}

describe('@control video', () => {
    it('maps a string prop to the video type', () => {
        const { attributes, warnings } = analyze(`
            /** @control video */
            clip?: string;
        `);

        expect(attributes.clip).toEqual({ type: 'video', optional: true });
        expect(warnings).toEqual([]);
    });

    it('applies to every item of a string array', () => {
        const { attributes } = analyze(`
            /** @control video */
            clips: string[];
        `);

        expect(attributes.clips).toEqual({
            type: 'array',
            items: { type: 'video' },
        });
    });

    it('warns on a non-string prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control video */
            count: number;
        `);

        expect(attributes.count).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('string props');
    });
});

describe('@control icon', () => {
    it('maps a string prop to the icon type', () => {
        const { attributes, warnings } = analyze(`
            /** @control icon */
            icon?: string;
        `);

        expect(attributes.icon).toEqual({ type: 'icon', optional: true });
        expect(warnings).toEqual([]);
    });

    it('applies to every item of a string array', () => {
        const { attributes } = analyze(`
            /** @control icon */
            icons: string[];
        `);

        expect(attributes.icons).toEqual({
            type: 'array',
            items: { type: 'icon' },
        });
    });

    it('works on a prop inside an array item type', () => {
        const { attributes } = analyze(`
            slides: {
                /** @control icon */
                icon: string;
                label: string;
            }[];
        `);

        expect(attributes.slides).toEqual({
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    icon: { type: 'icon' },
                    label: { type: 'string' },
                },
            },
        });
    });

    it('warns on a non-string prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control icon */
            count: number;
        `);

        expect(attributes.count).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('string props');
    });
});

describe('@control number', () => {
    it('adds optional bounds to a number prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control number min=1 max=12 step=1 */
            columns: number;
        `);

        expect(attributes.columns).toEqual({
            type: 'number',
            min: 1,
            max: 12,
            step: 1,
        });
        expect(warnings).toEqual([]);
    });

    it('accepts the tag without parameters', () => {
        const { attributes, warnings } = analyze(`
            /** @control number */
            columns: number;
        `);

        expect(attributes.columns).toEqual({ type: 'number' });
        expect(warnings).toEqual([]);
    });

    it('accepts negative and decimal values', () => {
        const { attributes } = analyze(`
            /** @control number min=-1.5 max=1.5 step=0.25 */
            offset: number;
        `);

        expect(attributes.offset).toEqual({
            type: 'number',
            min: -1.5,
            max: 1.5,
            step: 0.25,
        });
    });

    it('ignores description words that are not key=value', () => {
        const { attributes, warnings } = analyze(`
            /** @control number min=0 Number of visible cards. */
            visible: number;
        `);

        expect(attributes.visible).toEqual({ type: 'number', min: 0 });
        expect(warnings).toEqual([]);
    });

    it('warns about unusable parameters and keeps the valid ones', () => {
        const { attributes, warnings } = analyze(`
            /** @control number min=abc max=10 step=0 */
            count: number;
        `);

        expect(attributes.count).toEqual({ type: 'number', max: 10 });
        expect(warnings).toHaveLength(2);
    });

    it('ignores both bounds when min is greater than max', () => {
        const { attributes, warnings } = analyze(`
            /** @control number min=10 max=1 */
            count: number;
        `);

        expect(attributes.count).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('greater');
    });

    it('warns about unknown parameters', () => {
        const { attributes, warnings } = analyze(`
            /** @control number minimum=1 */
            count: number;
        `);

        expect(attributes.count).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('minimum');
    });

    it('warns on a string prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control number */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('number props');
    });
});

describe('@control range', () => {
    it('keeps the number type and adds the slider variant', () => {
        const { attributes, warnings } = analyze(`
            /** @control range min=0 max=1 step=0.1 */
            overlay?: number;
        `);

        expect(attributes.overlay).toEqual({
            type: 'number',
            control: 'range',
            min: 0,
            max: 1,
            step: 0.1,
            optional: true,
        });
        expect(warnings).toEqual([]);
    });

    it('does not require a step', () => {
        const { attributes } = analyze(`
            /** @control range min=1 max=5 */
            columns: number;
        `);

        expect(attributes.columns).toEqual({
            type: 'number',
            control: 'range',
            min: 1,
            max: 5,
        });
    });

    it('applies to every item of a number array', () => {
        const { attributes } = analyze(`
            /** @control range min=0 max=10 */
            weights: number[];
        `);

        expect(attributes.weights).toEqual({
            type: 'array',
            items: {
                type: 'number',
                control: 'range',
                min: 0,
                max: 10,
            },
        });
    });

    it('needs min and max, otherwise warns and stays a number', () => {
        const { attributes, warnings } = analyze(`
            /** @control range */
            a: number;

            /** @control range max=10 */
            b: number;
        `);

        // The whole tag is ignored, so no stray bounds are left behind.
        expect(attributes.a).toEqual({ type: 'number' });
        expect(attributes.b).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(2);
        expect(warnings[0]).toContain('min and max');
    });

    it('reports an invalid parameter once, not twice', () => {
        const { attributes, warnings } = analyze(`
            /** @control range min=abc max=10 */
            a: number;
        `);

        expect(attributes.a).toEqual({ type: 'number' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('"min"');
    });

    it('warns on a non-number prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control range min=0 max=1 */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('number props');
    });
});

describe('@control radio', () => {
    it('keeps the enum and adds the radio variant', () => {
        const { attributes, warnings } = analyze(`
            /** @control radio */
            align?: 'left' | 'center' | 'right';
        `);

        expect(attributes.align).toEqual({
            type: 'string',
            enum: ['left', 'center', 'right'],
            control: 'radio',
            optional: true,
        });
        expect(warnings).toEqual([]);
    });

    it('works with numeric unions', () => {
        const { attributes } = analyze(`
            /** @control radio */
            columns: 2 | 3 | 4;
        `);

        expect(attributes.columns).toMatchObject({
            type: 'number',
            enum: [2, 3, 4],
            control: 'radio',
        });
    });

    it('warns on a prop without a fixed set of values', () => {
        const { attributes, warnings } = analyze(`
            /** @control radio */
            title: string;

            /** @control radio */
            flag: boolean;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(attributes.flag).toEqual({ type: 'boolean' });
        expect(warnings).toHaveLength(2);
        expect(warnings[0]).toContain('literal union');
    });
});

describe('@control checkbox', () => {
    it('keeps the boolean type and adds the checkbox variant', () => {
        const { attributes, warnings } = analyze(`
            /** @control checkbox */
            agree?: boolean;
        `);

        expect(attributes.agree).toEqual({
            type: 'boolean',
            control: 'checkbox',
            optional: true,
        });
        expect(warnings).toEqual([]);
    });

    it('warns on a non-boolean prop', () => {
        const { attributes, warnings } = analyze(`
            /** @control checkbox */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('boolean props');
    });
});

describe('tags that take no parameters', () => {
    it('warns about stray key=value parameters and still applies', () => {
        const { attributes, warnings } = analyze(`
            /** @control image max=3 */
            cover: string;
        `);

        expect(attributes.cover).toEqual({ type: 'image' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('takes no parameters');
    });
});
