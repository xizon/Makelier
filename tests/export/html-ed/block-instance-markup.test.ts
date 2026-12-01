
import { describe, expect, it } from 'vitest';

import {
    injectBlockInstanceIds,
} from '../../../core/export/html-ed/block-instance-markup.ts';

import type {
    CollectedBlockInstance,
} from '../../../core/export/shared/block-editor/block-instance-collector.ts';

import type {
    DiscoveredBlock,
} from '../../../core/export/shared/block-editor/ed-types.ts';
/*
npx vitest run tests/export/html-ed/block-instance-markup.test.ts
*/

function createBlock(
    componentName: string,
    manifestName: string,
): DiscoveredBlock {
    return {
        componentName,
        componentDir: `/components/${componentName}`,
        templatePath: `/components/${componentName}/template.tsx`,
        manifest: {
            name: manifestName,
        } as DiscoveredBlock['manifest'],
        config: {} as DiscoveredBlock['config'],
    };
}

function createInstance(
    id: string,
    name: string,
): CollectedBlockInstance {
    return {
        id,
        name,
        attributes: {},
    };
}

describe('injectBlockInstanceIds', () => {
    const blocks = [
        createBlock('hero', 'hero'),
        createBlock('card', 'card'),
    ];

    it('injects an ID into a single Block', () => {
        const html = '<section data-component="hero">Hero</section>';

        const result = injectBlockInstanceIds(
            html,
            [createInstance('hero-001', 'hero')],
            blocks,
        );

        expect(result).toContain(
            'data-mkl-block-id="hero-001"',
        );
    });

    it('assigns IDs to repeated Blocks in order', () => {
        const html = `
            <section data-component="hero">One</section>
            <section data-component="hero">Two</section>
        `;

        const result = injectBlockInstanceIds(
            html,
            [
                createInstance('hero-001', 'hero'),
                createInstance('hero-002', 'hero'),
            ],
            blocks,
        );

        expect(result.indexOf('hero-001'))
            .toBeLessThan(result.indexOf('hero-002'));
    });

    it('handles different Block types', () => {
        const html = `
            <section data-component="hero">Hero</section>
            <article data-component="card">Card</article>
        `;

        const result = injectBlockInstanceIds(
            html,
            [
                createInstance('hero-001', 'hero'),
                createInstance('card-001', 'card'),
            ],
            blocks,
        );

        expect(result).toContain('data-mkl-block-id="hero-001"');
        expect(result).toContain('data-mkl-block-id="card-001"');
    });

    it('throws when a collected instance is not rendered', () => {
        const html = '<section data-component="hero">Hero</section>';

        expect(() => injectBlockInstanceIds(
            html,
            [
                createInstance('hero-001', 'hero'),
                createInstance('hero-002', 'hero'),
            ],
            blocks,
        )).toThrow(/Block instance mismatch/);
    });

    it('replaces an existing instance ID', () => {
        const html = `
            <section
                data-component="hero"
                data-mkl-block-id="old-id"
            >Hero</section>
        `;

        const result = injectBlockInstanceIds(
            html,
            [createInstance('hero-001', 'hero')],
            blocks,
        );

        expect(result).toContain('data-mkl-block-id="hero-001"');
        expect(result).not.toContain('old-id');

        expect(
            result.match(/data-mkl-block-id=/g),
        ).toHaveLength(1);
    });
});
