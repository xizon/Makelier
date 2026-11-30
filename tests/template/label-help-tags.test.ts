
/*
`@label` and `@help`, and the spelling of the control tag:
`@type` (with `@makelier` as an older alias).

npx vitest run tests/template/label-help-tags.test.ts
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

describe('control tag spelling', () => {
    it('still accepts @makelier as an older spelling', () => {
        const { attributes, warnings } = analyze(`
            /** @makelier image */
            cover: string;

            /** @makelier range min=0 max=1 step=0.1 */
            overlay: number;
        `);

        expect(attributes.cover).toEqual({ type: 'image' });
        expect(attributes.overlay).toMatchObject({
            type: 'number',
            control: 'range',
            max: 1,
        });
        expect(warnings).toEqual([]);
    });

    it('reads the control from @type even though TypeScript owns the tag', () => {
        const { attributes } = analyze(`
            /** @type range min=2 max=8 */
            columns: number;
        `);

        expect(attributes.columns).toMatchObject({
            control: 'range',
            min: 2,
            max: 8,
        });
    });

    it('ignores a real type annotation such as @type {string}', () => {
        const { attributes, warnings } = analyze(`
            /** @type {string} */
            title: string;

            /** @type {import('./x').Y} */
            other: string;
        `);

        expect(attributes).toEqual({
            title: { type: 'string' },
            other: { type: 'string' },
        });
        expect(warnings).toEqual([]);
    });

    it('names @type in warnings', () => {
        const { warnings } = analyze(`
            /** @type imgae */
            cover: string;
        `);

        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('@type');
        expect(warnings[0]).toContain('imgae');
    });
});

describe('@label', () => {
    it('sets the label of a plain prop, without any control tag', () => {
        const { attributes, warnings } = analyze(`
            /** @label Subtitle */
            sub?: string;
        `);

        expect(attributes.sub).toEqual({
            type: 'string',
            label: 'Subtitle',
            optional: true,
        });
        expect(warnings).toEqual([]);
    });

    it('works next to a control tag, on the same line or below it', () => {
        const { attributes } = analyze(`
            /** @type image  @label Select Your Image */
            a: string;

            /**
             * @type image
             * @label Hero picture
             */
            b: string;
        `);

        expect(attributes.a).toEqual({ type: 'image', label: 'Select Your Image' });
        expect(attributes.b).toEqual({ type: 'image', label: 'Hero picture' });
    });

    it('uses only the first line', () => {
        const { attributes } = analyze(`
            /**
             * @label Select Your Image
             * Longer notes for developers.
             */
            a: string;
        `);

        expect(attributes.a).toEqual({
            type: 'string',
            label: 'Select Your Image',
        });
    });

    it('does not turn the description into a label', () => {
        const { attributes } = analyze(`
            /** Notice title. */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
    });

    it('works on numbers, booleans, unions and arrays', () => {
        const { attributes } = analyze(`
            /** @label Columns */
            n: number;

            /** @label Show badge */
            b: boolean;

            /** @label Alignment */
            align: 'left' | 'right';

            /** @label Gallery */
            gallery: string[];
        `);

        expect(attributes.n).toMatchObject({ label: 'Columns' });
        expect(attributes.b).toMatchObject({ label: 'Show badge' });
        expect(attributes.align).toMatchObject({ label: 'Alignment' });
        // The label belongs to the array, not to its items.
        expect(attributes.gallery).toEqual({
            type: 'array',
            label: 'Gallery',
            items: { type: 'string' },
        });
    });

    it('works on props inside objects and array items', () => {
        const { attributes } = analyze(`
            slides: {
                /** @label Slide picture */
                /** @type image */
                picture: string;
                caption: string;
            }[];
        `);

        expect(attributes.slides).toEqual({
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    picture: { type: 'image', label: 'Slide picture' },
                    caption: { type: 'string' },
                },
            },
        });
    });

    it('works on children', () => {
        const { attributes } = analyze(`
            /** @label Body text */
            children?: any;
        `);

        expect(attributes.children).toEqual({
            type: 'html',
            label: 'Body text',
            optional: true,
        });
    });

    it('warns about a label without text and ignores it', () => {
        const { attributes, warnings } = analyze(`
            /** @label */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('@label');
    });
});

describe('@help', () => {
    it('sets the help text', () => {
        const { attributes, warnings } = analyze(`
            /** @help Shown under the field */
            title: string;
        `);

        expect(attributes.title).toEqual({
            type: 'string',
            help: 'Shown under the field',
        });
        expect(warnings).toEqual([]);
    });

    it('joins a help text that wraps onto several lines', () => {
        const { attributes } = analyze(`
            /**
             * @help Choose a high-resolution
             *       image for the hero.
             */
            title: string;
        `);

        expect(attributes.title).toMatchObject({
            help: 'Choose a high-resolution image for the hero.',
        });
    });

    it('combines with @label and the control tag', () => {
        const { attributes, warnings } = analyze(`
            /**
             * @type range min=0 max=1 step=0.1
             * @label Overlay strength
             * @help 0 is clear, 1 is solid.
             */
            overlay: number;
        `);

        expect(attributes.overlay).toEqual({
            type: 'number',
            control: 'range',
            min: 0,
            max: 1,
            step: 0.1,
            label: 'Overlay strength',
            help: '0 is clear, 1 is solid.',
        });
        expect(warnings).toEqual([]);
    });

    it('warns about help without text and ignores it', () => {
        const { attributes, warnings } = analyze(`
            /** @help */
            title: string;
        `);

        expect(attributes.title).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('@help');
    });
});
