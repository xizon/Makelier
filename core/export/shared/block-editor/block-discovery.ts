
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


    // FIX: Resolve the issue where imported type objects are not correctly parsed
    /*
    DO NOT USE:

    const project = new Project({
        useInMemoryFileSystem: true,
    });

    // Create an independent TypeScript project that uses an in-memory file system, 
    // without automatically loading files or configurations from any existing project.
    // !!!IMPORTANT: ONLY "template.tsx", Cannot include types or interfaces imported within the file.
    */
    const siteRoot = path.resolve(
        componentsDir,
        '../..',
    );

    const project = new Project({
        tsConfigFilePath: path.resolve(
            siteRoot,
            'tsconfig.json',
        ),
    });

    // -----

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
            
            // FIX: Resolve the issue where imported type objects are not correctly parsed
            /*
            DO NOT USE:


            project.createSourceFile(
                templatePath,
                fs.readFileSync(templatePath, 'utf8'),
                { overwrite: true },
            );
            */
            const sourceFile = project.getSourceFile(
                templatePath,
            );

            if (!sourceFile) {
                throw new Error(
                    `Template source not found: ${templatePath}`,
                );
            }

            // ------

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
