
import { describe, expect, it } from 'vitest';

import {
    generateHtmlEditorPages,
} from '../../../core/doc/html-ed/custom-content.ts';

import type {
    DiscoveredBlock,
    RenderedEditorPage,
} from '../../../core/utils/types.ts';


function createRenderedPage(
    slug: string,
    body: string,
    blockInstances: RenderedEditorPage['blockInstances'],
    title = '',
): RenderedEditorPage {
    return {
        page: {
            slug,
            dir: slug,
            bodyClass: '',
            templatePath: '',
            clientPath: '',
            clientFile: '',
            clientRel: '',
            htmlFileName: `${slug}.html`,
            seo: {
                lang: 'en',
                title,
            },
        },
        body,
        cssHrefs: [],
        jsHrefs: [],
        blockInstances,
    };
}


function createBlock(
    componentName: string,
    name: string,
    description = '',
): DiscoveredBlock {
    return {
        componentName,
        componentDir: '',
        templatePath: '',
        manifest: {
            name,
            description,
        },
        config: {} as DiscoveredBlock['config'],
    };
}


describe('generateHtmlEditorPages', () => {
    it('generates documentation for all rendered pages', () => {
        const renderedPages: RenderedEditorPage[] = [
            createRenderedPage(
                'index',
                `
                    <main>
                        <section data-block-id="hero-1">
                            <h1>Home page</h1>
                        </section>
                    </main>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
            createRenderedPage(
                'about',
                `
                    <main>
                        <section data-block-id="about-1">
                            <h1>About us</h1>
                        </section>
                    </main>
                `,
                [
                    {
                        id: 'about-1',
                        name: 'about',
                    },
                ],
                'About',
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
            createBlock('about', 'About Section'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result).toHaveLength(2);

        expect(result[0]).toMatchObject({
            id: 'index',
            title: 'Home',
        });

        expect(result[1]).toMatchObject({
            id: 'about',
            title: 'About',
        });

        expect(result[0].components).toHaveLength(1);
        expect(result[1].components).toHaveLength(1);

        expect(result[0].components[0].title).toBe('Hero');
        expect(result[1].components[0].title).toBe('About Section');
    });


    it('generates component documentation from rendered HTML', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <main>
                        <section data-block-id="hero-1" class="hero">
                            <h1>Hello World</h1>
                            <p>Welcome to our website.</p>
                        </section>
                    </main>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock(
                'hero',
                'Hero',
                'Main page hero section.',
            ),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components).toHaveLength(1);

        expect(result[0].components[0]).toMatchObject({
            id: 'hero-1',
            title: 'Hero',
            description: 'Main page hero section.',
        });

        expect(result[0].components[0].html).toContain(
            '<h1>Hello World</h1>',
        );

        expect(result[0].components[0].html).toContain(
            '<p>Welcome to our website.</p>',
        );
    });


    it('uses the Block description from its manifest', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Hero</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock(
                'hero',
                'Hero Banner',
                'A customizable hero section.',
            ),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components[0].description).toBe(
            'A customizable hero section.',
        );
    });


    it('extracts the actual rendered HTML for each component', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <main>
                        <section data-block-id="hero-1" class="hero">
                            <h1>Hero Title</h1>
                        </section>

                        <section data-block-id="text-1" class="text-section">
                            <p>Text Content</p>
                        </section>
                    </main>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                    {
                        id: 'text-1',
                        name: 'text',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
            createBlock('text', 'Text Section'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components).toHaveLength(2);

        const hero = result[0].components[0];
        const text = result[0].components[1];

        expect(hero.html).toContain('<h1>Hero Title</h1>');
        expect(hero.html).not.toContain('Text Content');

        expect(text.html).toContain('<p>Text Content</p>');
        expect(text.html).not.toContain('Hero Title');
    });


    it('extracts components from multiple rendered pages', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Home Hero</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
            createRenderedPage(
                'about',
                `
                    <section data-block-id="hero-2">
                        <h1>About Hero</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-2',
                        name: 'hero',
                    },
                ],
                'About',
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result).toHaveLength(2);

        expect(result[0].components[0].id).toBe('hero-1');
        expect(result[0].components[0].html).toContain('Home Hero');

        expect(result[1].components[0].id).toBe('hero-2');
        expect(result[1].components[0].html).toContain('About Hero');
    });


    it('keeps component instances with repeated names separately', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>First Hero</h1>
                    </section>

                    <section data-block-id="hero-2">
                        <h1>Second Hero</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                    {
                        id: 'hero-2',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components).toHaveLength(2);

        expect(result[0].components[0].title).toBe('Hero');
        expect(result[0].components[1].title).toBe('Hero 2');

        expect(result[0].components[0].html).toContain('First Hero');
        expect(result[0].components[1].html).toContain('Second Hero');
    });


    it('uses the component name when manifest name is missing', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="text-reveal-1">
                        <p>Animated text</p>
                    </section>
                `,
                [
                    {
                        id: 'text-reveal-1',
                        name: 'text-reveal',
                    },
                ],
            ),
        ];

        const blocks: DiscoveredBlock[] = [
            {
                componentName: 'text-reveal',
                componentDir: '',
                templatePath: '',
                manifest: {
                    description: 'Animated text component.',
                },
                config: {} as DiscoveredBlock['config'],
            },
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components[0].title).toBe('Text Reveal');
        expect(result[0].components[0].description).toBe(
            'Animated text component.',
        );
    });


    it('keeps the component description empty when manifest description is missing', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Hello</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const blocks: DiscoveredBlock[] = [
            {
                componentName: 'hero',
                componentDir: '',
                templatePath: '',
                manifest: {
                    name: 'Hero',
                },
                config: {} as DiscoveredBlock['config'],
            },
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components[0].description).toBe('');
    });


    it('skips block instances whose definitions do not exist', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Hero</h1>
                    </section>

                    <section data-block-id="unknown-1">
                        <p>Unknown component</p>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                    {
                        id: 'unknown-1',
                        name: 'unknown',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components).toHaveLength(1);
        expect(result[0].components[0].id).toBe('hero-1');
    });


    it('skips component instances without matching rendered HTML', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Hero</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                    {
                        id: 'hero-2',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const blocks = [
            createBlock('hero', 'Hero'),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            blocks,
        );

        expect(result[0].components).toHaveLength(1);
        expect(result[0].components[0].id).toBe('hero-1');
    });


    it('handles pages without block instances', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                '<main><h1>Empty page</h1></main>',
                [],
            ),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            [],
        );

        expect(result).toHaveLength(1);

        expect(result[0]).toMatchObject({
            id: 'index',
            title: 'Home',
            components: [],
        });
    });


    it('uses the page SEO title when available', () => {
        const renderedPages = [
            createRenderedPage(
                'contact-us',
                '<main><h1>Contact</h1></main>',
                [],
                'Contact Us',
            ),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            [],
        );

        expect(result[0].title).toBe('Contact Us');
    });


    it('humanizes the page slug when SEO title is empty', () => {
        const renderedPages = [
            createRenderedPage(
                'contact-us',
                '<main><h1>Contact</h1></main>',
                [],
                '   ',
            ),
        ];

        const result = generateHtmlEditorPages(
            renderedPages,
            [],
        );

        expect(result[0].title).toBe('Contact Us');
    });


    it('returns an empty array when there are no rendered pages', () => {
        const result = generateHtmlEditorPages([], []);

        expect(result).toEqual([]);
    });


    it('returns no components when no block definitions are provided', () => {
        const renderedPages = [
            createRenderedPage(
                'index',
                `
                    <section data-block-id="hero-1">
                        <h1>Hello</h1>
                    </section>
                `,
                [
                    {
                        id: 'hero-1',
                        name: 'hero',
                    },
                ],
            ),
        ];

        const result = generateHtmlEditorPages(renderedPages);

        expect(result[0].components).toEqual([]);
    });
});
