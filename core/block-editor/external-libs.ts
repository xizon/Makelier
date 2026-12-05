import fs from 'node:fs';
import path from 'node:path';

import {
    EXTERNAL_GLOBALS,
    EXTERNAL_LIB,
} from '../utils/const.ts';

import type { ExternalLibraryList } from '../utils/types.ts';

/**
 * Shared by the WordPress exporters (wp-blocks, wp-theme).
 */

/**
 * Discover external libraries from package.json.
 *
 * Only dependencies supported by both EXTERNAL_GLOBALS
 * and EXTERNAL_LIB will be included.
 */
export function getExternalLibraries(siteRoot: string): ExternalLibraryList[] {
    const packagePath = path.join(siteRoot, 'package.json');

    if (!fs.existsSync(packagePath)) {
        return [];
    }

    const packageJson = JSON.parse(
        fs.readFileSync(packagePath, 'utf8'),
    );

    const dependencies = packageJson.dependencies ?? {};

    return Object.keys(dependencies)
        .filter(name => EXTERNAL_GLOBALS[name] && EXTERNAL_LIB[name])
        .map((name): ExternalLibraryList => ({
            name,
            fileName: EXTERNAL_LIB[name].fileName,
            ver: EXTERNAL_LIB[name].ver,
        }));
}

/**
 * Copy external JavaScript libraries into the plugin.
 */
export function copyExternalScripts(
    siteRoot: string,
    pluginDir: string,
): void {
    const libraries = getExternalLibraries(siteRoot);

    if (libraries.length === 0) {
        return;
    }

    // bundled external libraries.
    const sourceDir = path.resolve(
        process.cwd(),
        'tools/externals-lib/js',
    );

    const outputDir = path.join(
        pluginDir,
        'assets',
        'js',
    );

    fs.mkdirSync(outputDir, { recursive: true });

    for (const { name, fileName } of libraries) {
        const sourcePath = path.join(sourceDir, fileName);
        const outputPath = path.join(outputDir, fileName);

        if (!fs.existsSync(sourcePath)) {
            throw new Error(
                `[Makelier] External library "${name}" not found: ${sourcePath}`,
            );
        }

        fs.copyFileSync(sourcePath, outputPath);
    }
}
