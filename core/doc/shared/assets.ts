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

    if (!bootstrap) {
        throw new Error(
            '[Makelier] Bootstrap is not configured in EXTERNAL_LIB.',
        );
    }

    const sourcePath = path.join(
        projectRoot,
        'tools',
        'externals-lib',
        'css',
        bootstrap.fileName,
    );

    if (!fs.existsSync(sourcePath)) {
        throw new Error(
            `[Makelier] Bootstrap CSS not found: ${sourcePath}`,
        );
    }

    const outputPath = path.join(
        outputDir,
        'assets',
        'css',
        bootstrap.fileName,
    );

    fs.mkdirSync(path.dirname(outputPath), {
        recursive: true,
    });

    fs.copyFileSync(sourcePath, outputPath);

    return {
        bootstrapVersion: bootstrap.ver,
    };
}