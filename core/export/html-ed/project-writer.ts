
import fs from 'node:fs/promises';
import path from 'node:path';

import type {
    DiscoveredBlock,
} from '../shared/block-editor/ed-types.ts';

import type {
    EditorPage,
} from './project-loader.ts';

import {
    createEditorProject,
} from './project-loader.ts';

export interface WriteEditorProjectOptions {
    outDir: string;
    blocks: DiscoveredBlock[];
    pages: EditorPage[];
}

/**
 * Write the HTML Editor project configuration.
 *
 * Output:
 * dist/html-editor/project.json
 */
export async function writeEditorProject(
    options: WriteEditorProjectOptions,
): Promise<string> {
    const {
        outDir,
        blocks,
        pages,
    } = options;

    const editorDir = path.resolve(
        outDir,
        'html-editor',
    );

    await fs.mkdir(editorDir, {
        recursive: true,
    });

    const project = createEditorProject(
        blocks,
        pages,
    );

    const outputFile = path.resolve(
        editorDir,
        'project.json',
    );

    await fs.writeFile(
        outputFile,
        JSON.stringify(project, null, 2) + '\n',
        'utf8',
    );

    console.log(
        `[Makelier] HTML Editor project generated: ${path.relative(outDir, outputFile)}`,
    );

    return outputFile;
}
