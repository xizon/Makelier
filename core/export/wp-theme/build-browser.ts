import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'vite';

const browserDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    'browser',
);

/**
 * Bundle the Customizer live-preview script.
 *
 * It imports the HTML Editor's own re-render code, plus Preact and
 * preact-render-to-string, so it has to be bundled into one file that
 * WordPress can load as a classic script.
 *
 * Output: <outDir>/customizer-preview.js
 */
export async function buildCustomizerPreview(
    outDir: string,
): Promise<void> {
    console.log('[Makelier] Building Customizer preview script...');

    await build({
        configFile: false,
        logLevel: 'warn',

        define: {
            'process.env.NODE_ENV': JSON.stringify('production'),
        },

        build: {
            outDir,
            emptyOutDir: false,
            sourcemap: false,
            minify: true,
            target: 'es2019',

            lib: {
                entry: path.join(browserDir, 'customizer-preview.ts'),
                name: 'MakelierCustomizerPreview',
                formats: ['iife'],
                fileName: () => 'customizer-preview.js',
            },
        },
    });

    console.log('[Makelier] Customizer preview script built.');
}
