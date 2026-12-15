
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
    DiscoveredBlock,
    RenderedEditorPage,
    SiteContext,
} from '../../utils/types.ts';

import {
    generateDocumentation,
} from '../shared/generator.ts';

import {
    generateHtmlEditorPages,
} from './custom-content.ts';


const configPath = fileURLToPath(
    new URL('./config.json', import.meta.url),
);


interface GenerateHtmlEditorDocumentationOptions {
    projectRoot: string;
    site: SiteContext;
    pages: RenderedEditorPage[];
    blocks: DiscoveredBlock[];
}


export async function generateHtmlEditorDocumentation(
    options: GenerateHtmlEditorDocumentationOptions,
): Promise<void> {
    const {
        projectRoot,
        site,
        pages,
        blocks,
    } = options;

    const dynamicPages = generateHtmlEditorPages(
        pages,
        blocks,
    );

    await generateDocumentation({
        projectRoot,
        outputDir: path.join(
            site.paths.dist,
            'html-editor',
            '__doc__',
        ),
        configPath,
        context: {
            site: {
                title: site.config.title,
                description: site.config.description ?? '',
                author: site.config.author,
            },
            theme: {
                title: site.config.title,
                version: site.config.version,
                requiresWp: '',
                requiresPhp: '',
                testedUpTo: '',
            },
            customizerPages: [],
            dynamicPages,
        },
    });
}
