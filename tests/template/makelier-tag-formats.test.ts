
/*
Which JSDoc comment formats are recognized as a `@makelier` tag.

npx vitest run tests/template/makelier-tag-formats.test.ts
*/

import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';

import { analyzeBlockConfig } from '../../core/engines/template/block-config-analyzer.ts';

function analyze(source: string) {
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
        source,
    );

    const result = analyzeBlockConfig(
        sourceFile,
        'test-component',
        (message) => warnings.push(message),
    );

    return { attributes: result.attributes, warnings };
}

/**
 * Wrap props in a Template so each case only lists its props.
 */
function withProps(props: string) {
    return `
        export interface Props {
            ${props}
        }

        export function Template(props: Props) {
            return <div />;
        }
    `;
}

describe('@makelier tag comment formats', () => {
    it('recognizes the formats used in real components', () => {
        const { attributes, warnings } = analyze(withProps(`
            /** Notice title. */
            /** @makelier image */
            title?: string;

            /** @makelier textarea */
            tags?: string;

            /** Tagline Here.   @makelier textarea */
            tagline?: string;

            /**   @makelier color */
            color?: string;
        `));

        expect(attributes).toEqual({
            title: { type: 'image', optional: true },
            tags: { type: 'textarea', optional: true },
            tagline: { type: 'textarea', optional: true },
            color: { type: 'color', optional: true },
        });

        expect(warnings).toEqual([]);
    });

    it('recognizes a tag on its own line in a multi-line comment', () => {
        const { attributes, warnings } = analyze(withProps(`
            /**
             * Hero picture.
             *
             * @makelier image
             */
            image: string;
        `));

        expect(attributes.image).toEqual({ type: 'image' });
        expect(warnings).toEqual([]);
    });

    it('recognizes a tag followed by more description text', () => {
        const { attributes, warnings } = analyze(withProps(`
            /** @makelier textarea Long intro paragraph. */
            intro: string;
        `));

        expect(attributes.intro).toEqual({ type: 'textarea' });
        expect(warnings).toEqual([]);
    });

    it('uses the first @makelier tag when several are written', () => {
        const { attributes } = analyze(withProps(`
            /**
             * @makelier image
             * @makelier color
             */
            value: string;
        `));

        expect(attributes.value).toEqual({ type: 'image' });
    });

    it('ignores non-JSDoc comments', () => {
        const { attributes, warnings } = analyze(withProps(`
            // @makelier image
            a: string;

            /* @makelier image */
            b: string;
        `));

        expect(attributes).toEqual({
            a: { type: 'string' },
            b: { type: 'string' },
        });

        // They are not tags at all, so there is nothing to warn about.
        expect(warnings).toEqual([]);
    });

    it('ignores other JSDoc tags', () => {
        const { attributes, warnings } = analyze(withProps(`
            /**
             * @deprecated use image2
             * @default ''
             */
            image: string;
        `));

        expect(attributes.image).toEqual({ type: 'string' });
        expect(warnings).toEqual([]);
    });

    it('treats a tag without a value as an unknown tag', () => {
        const { attributes, warnings } = analyze(withProps(`
            /** @makelier */
            image: string;
        `));

        expect(attributes.image).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
    });

    it('works on a type alias as well as an interface', () => {
        const { attributes } = analyze(`
            type Props = {
                /** @makelier image */
                image?: string;
                /**   @makelier color */
                accent?: string;
            };

            export function Template({ image = '' }: Props) {
                return <div />;
            }
        `);

        expect(attributes).toEqual({
            image: { type: 'image', optional: true },
            accent: { type: 'color', optional: true },
        });
    });
});
