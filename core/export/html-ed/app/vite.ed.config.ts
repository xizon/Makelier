
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, type UserConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import postcssNesting from 'postcss-nesting';

const appDir = path.dirname(fileURLToPath(import.meta.url));

export function createEditorViteConfig(
    distDir: string,
): UserConfig {
    return defineConfig({
        root: appDir,
        base: './',

        plugins: [
            tailwindcss(),
        ],

        css: {
            postcss: {
                plugins: [
                    postcssNesting({
                        noIsPseudoSelector: true,
                    }),
                ],
            },
        },

        build: {
            outDir: path.resolve(distDir, 'html-editor'),
            emptyOutDir: true,
            assetsDir: 'assets',
        },
    });
}
