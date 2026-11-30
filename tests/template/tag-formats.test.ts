
/*
Which JSDoc comment formats are recognized as a `@type` tag.

npx vitest run tests/template/tag-formats.test.ts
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

describe('@type tag comment formats', () => {
    it('recognizes the formats used in real components', () => {
        const { attributes, warnings } = analyze(withProps(`
            /** Notice title. */
            /** @type image */
            title?: string;

            /** @type textarea */
            tags?: string;

            /** Tagline Here.   @type textarea */
            tagline?: string;

            /**   @type color */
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
             * @type image
             */
            image: string;
        `));

        expect(attributes.image).toEqual({ type: 'image' });
        expect(warnings).toEqual([]);
    });

    it('recognizes a tag followed by more description text', () => {
        const { attributes, warnings } = analyze(withProps(`
            /** @type textarea Long intro paragraph. */
            intro: string;
        `));

        expect(attributes.intro).toEqual({ type: 'textarea' });
        expect(warnings).toEqual([]);
    });

    it('uses the first @type tag when several are written', () => {
        const { attributes } = analyze(withProps(`
            /**
             * @type image
             * @type color
             */
            value: string;
        `));

        expect(attributes.value).toEqual({ type: 'image' });
    });

    it('ignores non-JSDoc comments', () => {
        const { attributes, warnings } = analyze(withProps(`
            // @type image
            a: string;

            /* @type image */
            b: string;
        `));

        expect(attributes).toEqual({
            a: { type: 'string' },
            b: { type: 'string' },
        });

        // They are not tags at all, so there is nothing to warn about.
        expect(warnings).toEqual([]);
    });

    it('needs the comment on its own line, above the prop', () => {
        // TypeScript treats a comment that shares a line with the previous
        // token (`{` or `;`) as that token's trailing comment, so it is
        // never attached to the prop that follows it.
        const { attributes, warnings } = analyze(`
            export interface Slide { /** @type image */ cover: string; label: string }

            export interface Props {
                slides: Slide[];
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(attributes.slides).toEqual({
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    cover: { type: 'string' },
                    label: { type: 'string' },
                },
            },
        });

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
            /** @type */
            image: string;
        `));

        expect(attributes.image).toEqual({ type: 'string' });
        expect(warnings).toHaveLength(1);
    });

    it('works on a type alias as well as an interface', () => {
        const { attributes } = analyze(`
            type Props = {
                /** @type image */
                image?: string;
                /**   @type color */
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
