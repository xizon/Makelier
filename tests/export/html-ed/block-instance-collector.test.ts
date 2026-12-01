
import { describe, expect, it } from 'vitest';

import {
    BlockInstanceCollector,
} from '../../../core/export/shared/block-editor/block-instance-collector.ts';

import type {
    BlockConfig,
} from '../../../core/utils/types.ts';

/*
npx vitest run tests/export/html-ed/block-instance-collector.test.ts
*/


function createConfig(
    attributes: Record<string, unknown>,
): BlockConfig {
    return {
        attributes,
    } as BlockConfig;
}

describe('BlockInstanceCollector', () => {
    it('generates incremental IDs for the same Block', () => {
        const collector = new BlockInstanceCollector();

        const first = collector.collect('hero', {
            title: 'First',
        });

        const second = collector.collect('hero', {
            title: 'Second',
        });

        expect(first).toBe('hero-001');
        expect(second).toBe('hero-002');
    });

    it('starts numbering independently for different Blocks', () => {
        const collector = new BlockInstanceCollector();

        expect(
            collector.collect('hero', {}),
        ).toBe('hero-001');

        expect(
            collector.collect('card', {}),
        ).toBe('card-001');

        expect(
            collector.collect('hero', {}),
        ).toBe('hero-002');
    });

    it('collects a registered Template VNode', () => {
        const collector = new BlockInstanceCollector();

        function HeroTemplate() {
            return null;
        }

        collector.registerTemplate(
            'hero',
            HeroTemplate,
            createConfig({
                title: { type: 'string' },
            }),
        );

        const id = collector.collectVNode(
            HeroTemplate,
            {
                title: 'Hello',
            },
        );

        expect(id).toBe('hero-001');

        expect(collector.getInstances()).toEqual([
            {
                id: 'hero-001',
                name: 'hero',
                attributes: {
                    title: 'Hello',
                },
            },
        ]);
    });

    it('ignores an unregistered Template', () => {
        const collector = new BlockInstanceCollector();

        function UnknownTemplate() {
            return null;
        }

        const id = collector.collectVNode(
            UnknownTemplate,
            {
                title: 'Hello',
            },
        );

        expect(id).toBeUndefined();
        expect(collector.getInstances()).toHaveLength(0);
    });

    it('keeps only attributes defined in Block Config', () => {
        const collector = new BlockInstanceCollector();

        function HeroTemplate() {
            return null;
        }

        collector.registerTemplate(
            'hero',
            HeroTemplate,
            createConfig({
                title: { type: 'string' },
                description: { type: 'string' },
            }),
        );

        collector.collectVNode(
            HeroTemplate,
            {
                title: 'Hello',
                description: 'Description',
                internalValue: 'Should be ignored',
            },
        );

        expect(collector.getInstances()[0].attributes).toEqual({
            title: 'Hello',
            description: 'Description',
        });
    });

    it('stores independent attribute snapshots', () => {
        const collector = new BlockInstanceCollector();

        function HeroTemplate() {
            return null;
        }

        collector.registerTemplate(
            'hero',
            HeroTemplate,
            createConfig({
                title: { type: 'string' },
                settings: { type: 'object' },
            }),
        );

        const attributes = {
            title: 'Original',
            settings: {
                color: 'red',
            },
        };

        collector.collectVNode(
            HeroTemplate,
            attributes,
        );

        attributes.title = 'Changed';
        attributes.settings.color = 'blue';

        expect(collector.getInstances()[0].attributes).toEqual({
            title: 'Original',
            settings: {
                color: 'red',
            },
        });

        const returned = collector.getInstances();

        returned[0].attributes.title = 'External Change';

        expect(collector.getInstances()[0].attributes.title)
            .toBe('Original');
    });
});
