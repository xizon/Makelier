/*
npx vitest run tests/export/html-ed/slots.test.ts
*/

import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import renderToString from 'preact-render-to-string';

import {
    BlockInstanceCollector,
} from '../../../core/export/shared/block-editor/block-instance-collector.ts';

import {
    withBlockInstanceCollection,
} from '../../../core/export/html-ed/vnode-collector.ts';

function Card(props: Record<string, unknown>) {
    return h('section', null, props.title as string, props.children as never);
}

describe('BlockInstanceCollector.encodeSlots', () => {
    function collect(tree: () => unknown) {
        const collector = new BlockInstanceCollector();

        collector.registerTemplate('card', Card, {
            name: 'card',
            attributes: { title: { type: 'string' } },
        } as never);

        withBlockInstanceCollection(
            collector,
            () => renderToString(tree() as never),
        );

        return collector;
    }

    it('stores JSX children as pre-rendered HTML, not as attributes', () => {
        const collector = collect(
            () => h(Card, { title: 'Hi' }, h('b', null, 'bold')),
        );

        const slots = collector.encodeSlots(
            (vnode) => renderToString(vnode as never),
        );

        expect(collector.getInstances()[0].attributes).toEqual({
            title: 'Hi',
        });

        expect(slots['card-001']).toEqual({
            children: { $html: '<b>bold</b>' },
        });
    });

    it('encodes arrays of VNodes and keeps plain data', () => {
        const collector = collect(
            () => h(Card, {
                title: 'Hi',
                slides: [h('i', null, 'a'), h('i', null, 'b')],
                style: { color: 'red' },
                onClick: () => {},
            } as never),
        );

        const slots = collector.encodeSlots(
            (vnode) => renderToString(vnode as never),
        );

        expect(slots['card-001']).toEqual({
            slides: [
                { $html: '<i>a</i>' },
                { $html: '<i>b</i>' },
            ],
            style: { color: 'red' },
        });
    });

    it('does not collect nested Blocks a second time', () => {
        const collector = collect(
            () => h(Card, { title: 'Outer' }, h(Card, { title: 'Inner' })),
        );

        collector.encodeSlots((vnode) => renderToString(vnode as never));

        expect(collector.getInstances()).toHaveLength(2);
    });

    it('keeps JSX out of attributes, even for a configured attribute', () => {
        const collector = new BlockInstanceCollector();

        collector.registerTemplate('card', Card, {
            name: 'card',
            attributes: {
                title: { type: 'string' },
                children: { type: 'html' },
            },
        } as never);

        withBlockInstanceCollection(
            collector,
            () => renderToString(
                h(Card, { title: 'Hi' }, h('b', null, 'jsx')) as never,
            ),
        );

        expect(collector.getInstances()[0].attributes).toEqual({
            title: 'Hi',
        });

        expect(
            collector.encodeSlots((v) => renderToString(v as never)),
        ).toEqual({
            'card-001': { children: { $html: '<b>jsx</b>' } },
        });
    });

    it('stores schema defaults as attributes, an explicit value wins', () => {
        const collector = new BlockInstanceCollector();

        collector.registerTemplate('card', Card, {
            name: 'card',
            attributes: {
                title: { type: 'string', default: 'Default' },
                count: { type: 'number', default: 3 },
                flag: { type: 'boolean' },
            },
        } as never);

        withBlockInstanceCollection(
            collector,
            () => renderToString(h(Card, { title: 'Mine' }) as never),
        );

        expect(collector.getInstances()[0].attributes).toEqual({
            title: 'Mine',
            count: 3,
        });
    });

    it('omits instances without slots', () => {
        const collector = collect(() => h(Card, { title: 'Hi' }));

        expect(
            collector.encodeSlots((v) => renderToString(v as never)),
        ).toEqual({});
    });
});
