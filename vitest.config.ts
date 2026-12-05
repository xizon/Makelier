import { defineConfig } from 'vitest/config';

export default defineConfig({
    root: '.',
    test: {
        include: [
            // Core
            'tests/**/*.test.ts',
            // Plugins keep their tests next to their code:
            // plugins/<id>/__tests__/*.test.ts
            'plugins/*/__tests__/**/*.test.ts',
        ],
        environment: 'node',
        globals: false,
    },
});
