import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
    GenerateWordPressDocumentationOptions
} from '../../utils/types.ts';

import {
    generateDocumentation,
} from '../shared/generator.ts';

import {
    generateCustomizerPages,
} from './customizer.ts';

const configPath = fileURLToPath(
    new URL('./config.json', import.meta.url),
);



export async function generateWordPressDocumentation(
    options: GenerateWordPressDocumentationOptions,
): Promise<void> {
    const {
        projectRoot,
        site,
        info,
        themeDir,
        project,
    } = options;

    const customizerPages = generateCustomizerPages(project);

    await generateDocumentation({
        projectRoot,
        outputDir: path.join(themeDir, '__doc__'),
        configPath,
        context: {
            site: {
                title: site.config.title,
                description: site.config.description ?? '',
                author: site.config.author,
            },
            theme: {
                title: info.title,
                version: info.version,
                requiresWp: info.requiresWp,
                requiresPhp: info.requiresPhp,
                testedUpTo: info.testedUpTo,
            },
            customizerPages,
        },
    });
}