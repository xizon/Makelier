

/*
npx vitest run tests/template/block-config-analyzer.test.ts
*/

import { describe, expect, it } from 'vitest';
import { Project } from 'ts-morph';

import { analyzeBlockConfig } from '../../core/engines/template/block-config-analyzer.ts';

function analyze(source: string) {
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

    return analyzeBlockConfig(sourceFile, 'test-component');
}

describe('analyzeBlockConfig', () => {

    it('should preserve supported members of primitive unions', () => {
        const result = analyze(`
        declare namespace JSX {
            interface Element {
                type: string;
            }
        }

        interface Props {
            title: string | JSX.Element;
            value: string | number;
            status: 'success' | 'error';
        }

        export function Template(props: Props) {
            return <div />;
        }
    `);

        expect(result.attributes).toEqual({
            title: { type: 'string' },
            value: {
                type: ['string', 'number'],
            },
            status: {
                type: 'string',
                enum: ['success', 'error'],
            },
        });
    });

    it('should analyze primitive props', () => {
        const result = analyze(`
            interface Props {
                title: string;
                count: number;
                active: boolean;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result).toEqual({
            name: 'test-component',
            attributes: {
                title: { type: 'string' },
                count: { type: 'number' },
                active: { type: 'boolean' },
            },
        });
    });

    it('should analyze optional props', () => {
        const result = analyze(`
            interface Props {
                title?: string;
                count?: number;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            title: {
                type: 'string',
                optional: true,
            },
            count: {
                type: 'number',
                optional: true,
            },
        });
    });

    it('should analyze primitive arrays', () => {
        const result = analyze(`
            interface Props {
                tags: string[];
                prices: number[];
                enabled: boolean[];
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            tags: {
                type: 'array',
                items: { type: 'string' },
            },
            prices: {
                type: 'array',
                items: { type: 'number' },
            },
            enabled: {
                type: 'array',
                items: { type: 'boolean' },
            },
        });
    });

    it('should analyze object arrays', () => {
        const result = analyze(`
            interface PricingRow {
                feature: string;
                price: number;
                enabled: boolean;
            }

            interface Props {
                rows: PricingRow[];
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            rows: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        feature: { type: 'string' },
                        price: { type: 'number' },
                        enabled: { type: 'boolean' },
                    },
                },
            },
        });
    });

    it('should analyze nested objects', () => {
        const result = analyze(`
            interface Settings {
                autoplay: boolean;
                duration: number;
            }

            interface Props {
                settings: Settings;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            settings: {
                type: 'object',
                properties: {
                    autoplay: { type: 'boolean' },
                    duration: { type: 'number' },
                },
            },
        });
    });

    it('should analyze nested object arrays', () => {
        const result = analyze(`
            interface Metadata {
                label: string;
                visible: boolean;
            }

            interface PricingRow {
                feature: string;
                metadata: Metadata;
            }

            interface Props {
                rows: PricingRow[];
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            rows: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        feature: { type: 'string' },
                        metadata: {
                            type: 'object',
                            properties: {
                                label: { type: 'string' },
                                visible: { type: 'boolean' },
                            },
                        },
                    },
                },
            },
        });
    });

    it('should exclude children and function props', () => {
        const result = analyze(`
            interface Props {
                title: string;
                children?: JSX.Element;
                onChange?: (value: string) => void;
                callback: Function;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            title: { type: 'string' },
            children: {
                type: 'html',
                optional: true,
            },
        });
    });


    it('should exclude unsupported object unions', () => {
        const result = analyze(`
            interface Props {
                value: string | { label: string };
                content: JSX.Element | (() => void);
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({});
    });

    it('should exclude unsupported props', () => {
        const result = analyze(`
            interface Props {
                element: JSX.Element;
                content: React.ReactNode;
                callback: () => void;
                anything: any;
                data: unknown;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({});
    });

    it('should analyze destructured Template parameters', () => {
        const result = analyze(`
            interface Props {
                title: string;
                count: number;
            }

            export function Template({ title, count }: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            title: { type: 'string' },
            count: { type: 'number' },
        });
    });

    it('should analyze arrow function Template declarations', () => {
        const result = analyze(`
            interface Props {
                title: string;
                active: boolean;
            }

            export const Template = (props: Props) => {
                return <div />;
            };
        `);

        expect(result.attributes).toEqual({
            title: { type: 'string' },
            active: { type: 'boolean' },
        });
    });

    it('should analyze inline props types', () => {
        const result = analyze(`
            export function Template(props: {
                title: string;
                count?: number;
            }) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            title: { type: 'string' },
            count: {
                type: 'number',
                optional: true,
            },
        });
    });

    it('should return empty attributes when Template has no props', () => {
        const result = analyze(`
            export function Template() {
                return <div />;
            }
        `);

        expect(result).toEqual({
            name: 'test-component',
            attributes: {},
        });
    });

    it('should respect the maximum recursion depth', () => {
        const result = analyze(`
            interface Level5 {
                value: string;
            }

            interface Level4 {
                nested: Level5;
            }

            interface Level3 {
                nested: Level4;
            }

            interface Level2 {
                nested: Level3;
            }

            interface Level1 {
                nested: Level2;
            }

            interface Props {
                data: Level1;
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        // Deeply nested properties should not cause infinite recursion.
        expect(result.name).toBe('test-component');
        expect(result.attributes).toEqual({
            data: {
                type: 'object',
                properties: {
                    nested: {
                        type: 'object',
                        properties: {
                            nested: {
                                type: 'object',
                                properties: {
                                    nested: {
                                        type: 'object',
                                        properties: {
                                            nested: {
                                                type: 'object',
                                                properties: {
                                                    value: {
                                                        type: 'string',
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
    });

    it('should exclude children from nested objects', () => {
        const result = analyze(`
            interface Item {
                label: string;
                children: Item[];
            }

            interface Props {
                items: Item[];
            }

            export function Template(props: Props) {
                return <div />;
            }
        `);

        expect(result.attributes).toEqual({
            items: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        label: { type: 'string' },
                    },
                },
            },
        });
    });

    describe('@control control tags', () => {
        function analyzeWithWarnings(source: string) {
            const warnings: string[] = [];

            const project = new Project({
                useInMemoryFileSystem: true,
                compilerOptions: { strict: true, jsx: 4 },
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

            return { result, warnings };
        }

        it('maps tagged string props to dedicated types', () => {
            const { result, warnings } = analyzeWithWarnings(`
                type Props = {
                    /** @control image */
                    image?: string;
                    imageAlt?: string;
                    /** @control color */
                    accent: string;
                    /** @control textarea */
                    bio: string;
                    /** @control html */
                    body: string;
                };

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes).toEqual({
                image: { type: 'image', optional: true },
                imageAlt: { type: 'string', optional: true },
                accent: { type: 'color' },
                bio: { type: 'textarea' },
                body: { type: 'html' },
            });

            expect(warnings).toEqual([]);
        });

        it('works with interfaces and destructured parameters', () => {
            const { result } = analyzeWithWarnings(`
                interface Props {
                    /**
                     * Hero picture.
                     * @control image
                     */
                    image?: string;
                }

                export function Template({ image = '' }: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes.image).toEqual({
                type: 'image',
                optional: true,
                default: '',
            });
        });

        it('applies a tag on a string array to every item', () => {
            const { result } = analyzeWithWarnings(`
                interface Props {
                    /** @control image */
                    gallery: string[];
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes.gallery).toEqual({
                type: 'array',
                items: { type: 'image' },
            });
        });

        it('applies tags inside nested objects and array items', () => {
            const { result } = analyzeWithWarnings(`
                interface Slide {
                    /** @control image */
                    picture: string;
                    caption: string;
                }

                interface Props {
                    slides: Slide[];
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes.slides).toEqual({
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        picture: { type: 'image' },
                        caption: { type: 'string' },
                    },
                },
            });
        });

        it('marks @control string props as plain text', () => {
            const { result, warnings } = analyzeWithWarnings(`
                interface Props {
                    /** @control string */
                    iframeSrc: string;
                    /** @control string */
                    labels: string[];
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes).toEqual({
                iframeSrc: { type: 'string', plain: true },
                labels: {
                    type: 'array',
                    items: { type: 'string', plain: true },
                },
            });

            expect(warnings).toEqual([]);
        });

        it('keeps untagged string props as plain strings', () => {
            const { result } = analyzeWithWarnings(`
                interface Props {
                    heroImage?: string;
                    cover: string;
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes).toEqual({
                heroImage: { type: 'string', optional: true },
                cover: { type: 'string' },
            });
        });

        it('warns about unknown tags and keeps the plain type', () => {
            const { result, warnings } = analyzeWithWarnings(`
                interface Props {
                    /** @control imgae */
                    image: string;
                    /** @control */
                    other: string;
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes).toEqual({
                image: { type: 'string' },
                other: { type: 'string' },
            });

            expect(warnings).toHaveLength(2);
            expect(warnings[0]).toContain('"image"');
            expect(warnings[0]).toContain('imgae');
        });

        it('warns when a tag is used on a non-string prop', () => {
            const { result, warnings } = analyzeWithWarnings(`
                interface Props {
                    /** @control image */
                    count: number;
                    /** @control color */
                    size: 'sm' | 'lg';
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes).toEqual({
                count: { type: 'number' },
                size: { type: 'string', enum: ['sm', 'lg'] },
            });

            expect(warnings).toHaveLength(2);
        });

        it('keeps children as html and warns when it is tagged', () => {
            const { result, warnings } = analyzeWithWarnings(`
                declare namespace JSX {
                    interface Element { type: string }
                }

                interface Props {
                    /** @control textarea */
                    children?: JSX.Element;
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes.children).toEqual({
                type: 'html',
                optional: true,
            });

            expect(warnings).toHaveLength(1);
        });

        it('does not fail without a warn callback', () => {
            const result = analyze(`
                interface Props {
                    /** @control nope */
                    image: string;
                }

                export function Template(props: Props) {
                    return <div />;
                }
            `);

            expect(result.attributes.image).toEqual({ type: 'string' });
        });
    });


    it('should extract default values from destructured Template parameters', () => {
        const result = analyze(`
        interface Props {
            textShow?: boolean;
            title?: string;
            count?: number;
            title2: string;
            title3: string;
            testArr?: string[];
            testArr2?: string[];
            testArr3: string[];
        }

        export function Template({
            textShow = true,
            title = 'Title Here',
            count = 0,
            title2 = '',
            title3,
            testArr,
            testArr2 = ['1', '2'],
            testArr3 = []
        }: Props) {
            return <div />;
        }
    `);

        expect(result.attributes).toEqual({
            textShow: {
                type: 'boolean',
                optional: true,
                default: true,
            },
            title: {
                type: 'string',
                optional: true,
                default: 'Title Here',
            },
            count: {
                type: 'number',
                optional: true,
                default: 0,
            },
            title2: {
                type: 'string',
                default: '',
            },
            title3: {
                type: 'string',
            },
            testArr: {
                type: 'array',
                items: {
                    type: 'string'
                },
                optional: true
            },
            testArr2: {
                type: 'array',
                items: {
                    type: 'string'
                },
                optional: true,
                default: ['1', '2']
            },
            testArr3: {
                type: 'array',
                items: {
                    type: 'string'
                },
                default: []
            } 
        });
    });


    it('should read defaults wrapped in `as const`, `satisfies` or `!`', () => {
        const result = analyze(`
        interface Props {
            tags?: string[];
            size?: 'sm' | 'md';
            settings?: { speed: number };
        }

        export function Template({
            tags = ['a', 'b'] as const,
            size = 'md' as const,
            settings = { speed: 2 } satisfies { speed: number },
        }: Props) {
            return <div />;
        }
    `);

        expect(result.attributes.tags?.default).toEqual(['a', 'b']);
        expect(result.attributes.size?.default).toBe('md');
        expect(result.attributes.settings?.default).toEqual({ speed: 2 });
    });

    it('should not invent a default for values it cannot evaluate', () => {
        const result = analyze(`
        const base = 'x';

        interface Props {
            a?: string;
            b?: string;
            c?: number;
        }

        export function Template({
            a = base,
            b = \`v-\${base}\`,
            c = 1 + 1,
        }: Props) {
            return <div />;
        }
    `);

        expect(result.attributes.a?.default).toBeUndefined();
        expect(result.attributes.b?.default).toBeUndefined();
        expect(result.attributes.c?.default).toBeUndefined();
    });

    it('should extract array and object defaults from destructured parameters', () => {
        const result = analyze(`
        interface Props {
            tags?: string[];
            settings?: {
                autoplay: boolean;
                duration: number;
            };
            slides?: Array<{
                image: string;
                visible: boolean;
            }>;
            empty?: {
                autoplay?: boolean;
                duration?: number;
            };
        }

        export function Template({
            tags = ['design', 'creative'],
            settings = {
                autoplay: true,
                duration: 5000,
            },
            slides = [
                { image: '/a.jpg', visible: true },
                { image: '/b.jpg', visible: false },
            ],
            empty = {},
        }: Props) {
            return <div />;
        }
    `);

        expect(result.attributes).toMatchObject({
            tags: {
                default: ['design', 'creative'],
            },
            settings: {
                default: {
                    autoplay: true,
                    duration: 5000,
                },
            },
            slides: {
                default: [
                    { image: '/a.jpg', visible: true },
                    { image: '/b.jpg', visible: false },
                ],
            },
            empty: {
                default: {},
            },
        });
    });



});
