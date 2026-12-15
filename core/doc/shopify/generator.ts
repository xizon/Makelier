import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { GenerateShopifyDocumentationOptions } from '../../utils/types.ts';

import { generateDocumentation } from '../shared/generator.ts';
import { generateShopifyDocPages } from './pages.ts';

const configPath = fileURLToPath(new URL('./config.json', import.meta.url));

/**
 * The documentation of a Shopify theme (same look as the WordPress one).
 *
 */
export async function generateShopifyDocumentation(options: GenerateShopifyDocumentationOptions): Promise<string> {
    const { projectRoot, site, info, themeDir, pages } = options;

    const outputDir = path.join(themeDir, '__doc__');

    await generateDocumentation({
        projectRoot,
        outputDir,
        configPath,
        context: {
            site: {
                title: site.config.title,
                description: site.config.description ?? '',
                author: site.config.author,
            },
            document: { title: info.title, version: info.version },
            dynamicPages: generateShopifyDocPages(pages),
        },
    });

    return outputDir;
}
