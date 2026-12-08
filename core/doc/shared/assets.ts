import fs from 'node:fs';
import path from 'node:path';

import { EXTERNAL_LIB } from '../../utils/const.ts';

import type {
    DocAssetResult,
} from '../../utils/types.ts';


export function copyDocumentationAssets(
    projectRoot: string,
    outputDir: string,
): DocAssetResult {
    const bootstrap = EXTERNAL_LIB.bootstrap;
    const highlight = EXTERNAL_LIB['highlight.js'];

    if (!bootstrap) {
        throw new Error(
            '[Makelier] Bootstrap is not configured in EXTERNAL_LIB.',
        );
    }

    if (!highlight) {
        throw new Error(
            '[Makelier] Highlight.js is not configured in EXTERNAL_LIB.',
        );
    }

    const assets = [
        {
            name: 'Bootstrap CSS',
            fileName: bootstrap.fileName,
            sourceDir: 'css',
            outputDir: 'css',
        },
        {
            name: 'Highlight.js',
            fileName: highlight.fileName,
            sourceDir: 'js',
            outputDir: 'js',
        },
    ];

    for (const asset of assets) {
        const sourcePath = path.join(
            projectRoot,
            'tools',
            'externals-lib',
            asset.sourceDir,
            asset.fileName,
        );

        if (!fs.existsSync(sourcePath)) {
            throw new Error(
                `[Makelier] ${asset.name} not found: ${sourcePath}`,
            );
        }

        const outputPath = path.join(
            outputDir,
            'assets',
            asset.outputDir,
            asset.fileName,
        );

        fs.mkdirSync(path.dirname(outputPath), {
            recursive: true,
        });

        fs.copyFileSync(sourcePath, outputPath);
    }

    return {
        bootstrapVersion: bootstrap.ver,
        highlightVersion: highlight.ver,
    };
}