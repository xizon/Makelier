
import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import renderToString from 'preact-render-to-string';

import {
    BlockInstanceCollector,
} from '../../../core/export/shared/block-editor/block-instance-collector.ts';

import {
    withBlockInstanceCollection,
} from '../../../core/export/html-ed/vnode-collector.ts';

import type {
    BlockConfig,
} from '../../../core/utils/types.ts';

/*
npx vitest run tests/export/html-ed/vnode-collector.test.ts
*/

function createConfig(): BlockConfig {
    return {
        attributes: {
            title: {},
        },
    } as unknown as BlockConfig;
}

describe('withBlockInstanceCollection', () => {
    it('collects nested Blocks during real Preact SSR', () => {
        const collector = new BlockInstanceCollector();

        function Card() {
            return h('article', {
                'data-component': 'card',
            }, 'Card');
        }

        function Hero() {
            return h('section', {
                'data-component': 'hero',
            }, h(Card, {}));
        }

        function Page() {
            return h(Hero, {});
        }

        collector.registerTemplate(
            'hero',
            Hero,
            createConfig(),
        );

        collector.registerTemplate(
            'card',
            Card,
            createConfig(),
        );

        const html = withBlockInstanceCollection(
            collector,
            () => renderToString(h(Page, {})),
        );

        const instances = collector.getInstances();

        expect(html.indexOf('data-component="hero"'))
            .toBeLessThan(
                html.indexOf('data-component="card"'),
            );

        expect(instances.map((instance) => instance.name))
            .toEqual(['hero', 'card']);
    });


    it('collects nested instances of the same Block type in DOM order', () => {
        const collector = new BlockInstanceCollector();

        function Hero(props: { nested?: boolean }) {
            return h(
                'section',
                { 'data-component': 'hero' },
                props.nested ? h(Hero, { nested: false }) : null,
            );
        }

        function Page() {
            return h(Hero, { nested: true });
        }

        collector.registerTemplate(
            'hero',
            Hero,
            createConfig(),
        );

        const html = withBlockInstanceCollection(
            collector,
            () => renderToString(h(Page, {})),
        );

        const instances = collector.getInstances();

        expect(
            instances.map((instance) => instance.id),
        ).toEqual([
            'hero-001',
            'hero-002',
        ]);

        expect(
            html.match(/data-component="hero"/g),
        ).toHaveLength(2);
    });

});
