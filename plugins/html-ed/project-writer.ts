
import fs from 'node:fs/promises';
import path from 'node:path';



import {
    createEditorProject,
} from '../../core/block-editor/project/project-loader.ts';


import type {
    DiscoveredBlock,
    EditorPage,
    WriteEditorProjectOptions,
} from '../../core/utils/types.ts';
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
