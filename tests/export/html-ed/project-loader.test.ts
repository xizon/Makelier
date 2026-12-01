
import { describe, expect, it } from 'vitest';

import {
    createEditorProject,
} from '../../../core/export/html-ed/project-loader.ts';

import type {
    DiscoveredBlock,
} from '../../../core/export/shared/block-editor/ed-types.ts';

/*
npx vitest run tests/export/html-ed/project-loader.test.ts
*/



describe('createEditorProject', () => {
    it('combines Block definitions and page instances', () => {
        const blocks = [
            {
                componentName: 'hero',
                componentDir: '/components/hero',
                templatePath: '/components/hero/template.tsx',
                manifest: {
                    name: 'hero',
                },
                config: {
                    attributes: {
                        title: {
                            type: 'string',
                        },
                    },
                },
            },
        ] as unknown as DiscoveredBlock[];

        const pages = [
            {
                path: '/',
                blocks: [
                    {
                        id: 'hero-001',
                        name: 'hero',
                        attributes: {
                            title: 'Welcome',
                        },
                    },
                ],
            },
        ];

        const project = createEditorProject(
            blocks,
            pages,
        );

        expect(project.version).toBe(1);

        expect(project.blocks).toHaveLength(1);
        expect(project.blocks[0].name).toBe('hero');

        expect(project.pages).toEqual(pages);
        expect(project.pages[0].blocks[0].id)
            .toBe('hero-001');
    });

    it('supports projects without Blocks or pages', () => {
        const project = createEditorProject([], []);

        expect(project).toEqual({
            version: 1,
            blocks: [],
            pages: [],
        });
    });
});
