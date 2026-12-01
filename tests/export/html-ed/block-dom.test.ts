// @vitest-environment happy-dom

/*
npx vitest run tests/export/html-ed/block-dom.test.ts
*/

import { beforeEach, describe, expect, it } from 'vitest';
import { h } from 'preact';

import {
    rerenderBlock,
    type BlockEditContext,
} from '../../../core/export/html-ed/app/utils/block-dom.ts';

import {
    renderBlockHtml,
} from '../../../core/export/html-ed/app/utils/block-renderer.ts';

import type {
    EditorBlockDefinition,
} from '../../../core/export/html-ed/project-loader.ts';

function Box({ title = '', children }: Record<string, any>) {
    return h(
        'div',
        { 'data-component': 'box', class: 'box' },
        h('h2', null, title),
        children,
    );
}

function Leaf({ text = '', html }: Record<string, any>) {
    return h('p', { 'data-component': 'leaf' }, text, html);
}

const blocks = [
    {
        name: 'box',
        title: 'Box',
        manifest: { name: 'box' },
        config: { name: 'box', attributes: { title: { type: 'string' } } },
    },
    {
        name: 'leaf',
        title: 'Leaf',
        manifest: { name: 'leaf' },
        config: {
            name: 'leaf',
            attributes: {
                text: { type: 'string' },
                children: { type: 'html' },
            },
        },
    },
] as unknown as EditorBlockDefinition[];

const templates: Record<string, (props: any) => any> = {
    box: Box,
    leaf: Leaf,
};

function createContext(
    edits: BlockEditContext['edits'],
): BlockEditContext {
    return {
        blocks,
        edits,
        getTemplate: (slug) => templates[slug],
        page: {
            path: 'home.html',
            blocks: [
                {
                    id: 'box-001',
                    name: 'box',
                    attributes: { title: 'Box' },
                    slots: {
                        // Original nested markup, as exported.
                        children: {
                            $mklHtml:
                                '<p data-component="leaf">original</p>',
                        },
                    },
                },
                {
                    id: 'leaf-001',
                    name: 'leaf',
                    attributes: { text: 'original' },
                },
            ],
        },
    };
}

describe('renderBlockHtml', () => {
    it('puts slot HTML back without escaping it', () => {
        const html = renderBlockHtml({
            Template: Box,
            attributes: { title: 'T <b>' },
            slots: { children: { $mklHtml: '<em>kept</em>' } },
            config: blocks[0].config,
        });

        expect(html).toContain('<h2>T &lt;b></h2>');
        expect(html).toContain('<em>kept</em>');
    });

    it('inserts an html attribute unescaped but sanitized', () => {
        const html = renderBlockHtml({
            Template: Leaf,
            attributes: {
                text: 'x',
                children: '<b onclick="x()">hi</b><script>1</script>',
            },
            config: blocks[1].config,
        });

        expect(html).toBe('<p data-component="leaf">x</p>');
    });
});

describe('rerenderBlock', () => {
    let doc: Document;

    beforeEach(() => {
        document.body.innerHTML = `
            <div data-component="box" class="box" data-mkl-block-id="box-001">
                <h2>Box</h2>
                <p data-component="leaf" data-mkl-block-id="leaf-001">original</p>
            </div>
            <div id="sibling">untouched</div>`;

        doc = document;
    });

    it('replaces only the target Block and keeps its ID', () => {
        const sibling = doc.getElementById('sibling');

        const result = rerenderBlock(
            doc,
            createContext({ 'box-001': { title: 'Changed' } }),
            'box-001',
        );

        expect(result?.root.querySelector('h2')?.textContent)
            .toBe('Changed');
        expect(result?.root.getAttribute('data-mkl-block-id'))
            .toBe('box-001');
        expect(doc.getElementById('sibling')).toBe(sibling);
    });

    it('re-assigns IDs to nested Blocks and re-applies their edits', () => {
        const result = rerenderBlock(
            doc,
            createContext({
                'box-001': { title: 'Changed' },
                'leaf-001': { text: 'edited nested' },
            }),
            'box-001',
        );

        const leaf = doc.querySelector('[data-mkl-block-id="leaf-001"]');

        expect(leaf?.textContent).toBe('edited nested');
        expect(result?.touched).toEqual(['box-001', 'leaf-001']);
    });

    it('keeps nested Blocks in their original state when unedited', () => {
        rerenderBlock(
            doc,
            createContext({ 'box-001': { title: 'Changed' } }),
            'box-001',
        );

        expect(
            doc.querySelector('[data-mkl-block-id="leaf-001"]')?.textContent,
        ).toBe('original');
    });

    it('calls beforeReplace once, and leaves the DOM alone on failure', () => {
        const old = doc.querySelector('[data-mkl-block-id="box-001"]');
        const calls: Element[] = [];

        rerenderBlock(
            doc,
            createContext({ 'box-001': { title: 'x' } }),
            'box-001',
            { beforeReplace: (element) => calls.push(element) },
        );

        expect(calls).toEqual([old]);

        const context = createContext({});

        context.getTemplate = () => undefined;

        const current = doc.querySelector('[data-mkl-block-id="box-001"]');

        expect(
            () => rerenderBlock(doc, context, 'box-001', {
                beforeReplace: () => calls.push(doc.body),
            }),
        ).toThrow(/not registered/);

        expect(calls).toHaveLength(1);
        expect(doc.querySelector('[data-mkl-block-id="box-001"]'))
            .toBe(current);
    });

    it('returns null for an unknown Block', () => {
        expect(
            rerenderBlock(doc, createContext({}), 'missing-001'),
        ).toBeNull();
    });
});
