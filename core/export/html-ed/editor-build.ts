
import { build } from 'vite';

import {
    createEditorViteConfig,
} from './app/vite.ed.config.ts';

/**
 * Build the standalone HTML Editor application.
 *
 * Output:
 * dist/html-editor/
 */
export async function buildHtmlEditor(
    distDir: string,
): Promise<void> {
    console.log(
        '[Makelier] Building HTML Editor application...',
    );

    await build(
        createEditorViteConfig(distDir),
    );

    console.log(
        '[Makelier] HTML Editor application built.',
    );
}
