
import fs from 'node:fs';
import path from 'node:path';
import { Project } from 'ts-morph';

import type {
    ComponentManifest,
} from '../../../utils/types.ts';

import {
    readJson,
} from '../../../utils/helper.ts';

import {
    analyzeBlockConfig,
} from '../../../engines/template/block-config-analyzer.ts';

import type {
    DiscoveredBlock,
} from './ed-types.ts';

export interface DiscoverBlockOptions {
    onWarning?: (message: string) => void;
    onError?: (componentName: string, error: unknown) => void;
}

/**
 * Discover component directories and analyze their Block configurations.
 *
 * Only components containing both manifest.json and template.tsx
 * are considered valid Blocks.
 */
export function discoverBlockDefinitions(
    componentsDir: string,
    options: DiscoverBlockOptions = {},
): DiscoveredBlock[] {
    const {
        onWarning,
        onError,
    } = options;

    if (!fs.existsSync(componentsDir)) {
        onWarning?.(
            `Components directory not found: ${componentsDir}`,
        );

        return [];
    }

    const directories = fs.readdirSync(componentsDir, {
        withFileTypes: true,
    }).filter((entry) => entry.isDirectory());

    const project = new Project({
        useInMemoryFileSystem: true,
    });

    const blocks: DiscoveredBlock[] = [];

    for (const entry of directories) {
        const componentName = entry.name;

        const componentDir = path.join(
            componentsDir,
            componentName,
        );

        const manifestPath = path.join(
            componentDir,
            'manifest.json',
        );

        const templatePath = path.join(
            componentDir,
            'template.tsx',
        );

        if (
            !fs.existsSync(manifestPath) ||
            !fs.existsSync(templatePath)
        ) {
            continue;
        }

        const manifest = readJson<ComponentManifest>(
            manifestPath,
        );

        if (!manifest || typeof manifest !== 'object') {
            onWarning?.(
                `Skipping "${componentName}": invalid manifest.json`,
            );

            continue;
        }

        try {
            const sourceFile = project.createSourceFile(
                templatePath,
                fs.readFileSync(templatePath, 'utf8'),
                {
                    overwrite: true,
                },
            );

            const config = analyzeBlockConfig(
                sourceFile,
                componentName,
                (message) => onWarning?.(
                    `${componentName}: ${message}`,
                ),
            );

            blocks.push({
                componentName,
                componentDir,
                templatePath,
                manifest,
                config,
            });
        } catch (error) {
            onError?.(componentName, error);
        }
    }

    return blocks;
}
