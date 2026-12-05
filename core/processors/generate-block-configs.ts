
import fs from 'node:fs';
import path from 'node:path';

import type {
    SiteContext,
    PluginInfo,
    WordPressBlockManifest,
    ComponentManifest
} from '../utils/types.ts';


import {
    writeBlockJson,
} from '../block-editor/wordpress-meta/block-json-generator.ts';

import {
    writeBlockConfig,
} from '../block-editor/wordpress-meta/block-config-generator.ts';

import {
    writeEditorEntry,
} from '../block-editor/wordpress-meta/editor-entry-generator.ts';

import {
    writeViewEntry,
} from '../block-editor/wordpress-meta/view-entry-generator.ts';


import {
    resolvePluginInfo,
} from '../block-editor/wordpress-meta/plugin-info.ts';


import { CONSOLE_COLORS } from '../utils/const.ts';

import {
    discoverBlockDefinitions,
} from '../block-editor/index.ts';

const {
    GREEN,
    YELLOW,
    RESET,
} = CONSOLE_COLORS;


/**
 * Convert a component directory name into a readable title.
 */
function toTitle(name: string): string {
    return name
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Generate WordPress block metadata from a component manifest.
 */
function createBlockMetadata(
    componentName: string,
    manifest: ComponentManifest,
    plugin: PluginInfo,
): WordPressBlockManifest {
    const name = manifest.name?.trim() || componentName;

    const metadata: WordPressBlockManifest = {
        apiVersion: 3,
        name: `${plugin.blockNamespace}/${name}`,
        title: toTitle(name),
        // Registered by the plugin (see block_categories_all filter),
        // so all blocks of a site are grouped together in the inserter.
        category: plugin.slug,
        editorScript: 'file:./edit.js',
        viewScript: 'file:./view.js',
        style: 'file:./component-pure.css',
    };

    if (manifest.description?.trim()) {
        metadata.description = manifest.description.trim();
    }

    return metadata;
}

/**
 * Generate WordPress block.json files for all valid components.
 */
export function generateBlockConfigs(site: SiteContext): void {
    const componentsDir = site.paths.components;

    if (!fs.existsSync(componentsDir)) {
        console.warn(
            `${YELLOW}[Makelier] Components directory not found: ${componentsDir}${RESET}`,
        );
        return;
    }

    const plugin = resolvePluginInfo(site);

    const outputRoot = path.join(
        site.root,
        '.makelier',
        'wp',
    );

    
    const blocks = discoverBlockDefinitions(
        componentsDir,
        {
            onWarning: (message) => console.warn(
                `${YELLOW}[Makelier] ${message}${RESET}`,
            ),
            onError: (componentName, error) => console.error(
                `[Makelier] Failed to analyze block "${componentName}":`,
                error,
            ),
        },
    );

    let generatedCount = 0;

    for (const block of blocks) {
        const {
            componentName,
            manifest,
            config,
        } = block;

        try {
            const metadata = createBlockMetadata(
                componentName,
                manifest,
                plugin,
            );

            const outputDir = path.join(
                outputRoot,
                componentName,
            );

            const outputPath = path.join(
                outputDir,
                'block.json',
            );

            writeBlockJson(
                metadata,
                config.attributes,
                outputPath,
                plugin.blockTitlePrefix,
            );

            const configPath = path.join(
                outputDir,
                'config.json',
            );

            writeBlockConfig(config, configPath);

            writeEditorEntry(
                componentName,
                site.root,
            );

            writeViewEntry(
                componentName,
                site.root,
            );

            generatedCount++;

            console.log(
                `${GREEN}[Makelier] Generated WordPress block: .makelier/wp/${componentName}/block.json${RESET}`,
            );
        } catch (error) {
            console.error(
                `[Makelier] Failed to generate WordPress block for "${componentName}":`,
                error,
            );
        }
    }



    console.log(
        `${GREEN}[Makelier] Generated ${generatedCount} WordPress block configuration(s).${RESET}`,
    );
}
