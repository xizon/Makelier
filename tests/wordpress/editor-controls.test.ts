
// @vitest-environment happy-dom

/*
Smoke tests: render the generated sidebar controls into a DOM and
interact with them.

npx vitest run tests/wordpress/editor-controls.test.ts
*/

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// These packages are not loadable in plain Node and only provide
// editor-only APIs that are not exercised in these tests.
vi.mock('@wordpress/blocks', () => ({
    registerBlockType: vi.fn(),
}));

vi.mock('@wordpress/block-editor', () => ({
    InspectorControls: ({ children }: any) => children,
    useBlockProps: () => ({}),
    MediaUploadCheck: ({ children }: any) => children,
    MediaUpload: ({ render }: any) => render({ open: () => {} }),
}));

import { DEFAULT_PREFIX } from '../../core/utils/const.ts';

import {
    createRoot,
    flushSync,
} from '@wordpress/element';

import { renderAttributeControl } from '../../core/export/wordpress/editor-generator.ts';

import type {
    BlockAttributeConfig,
    AttributeValues,
} from '../../core/utils/types.ts';

let container: HTMLElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(() => {
    flushSync(() => {
        root.unmount();
    });

    container.remove();
});

function mount(
    name: string,
    config: BlockAttributeConfig,
    initial: unknown,
) {
    const state: AttributeValues = { [name]: initial };
    const changes: AttributeValues[] = [];

    function render() {
        flushSync(() => {
            root.render(
                renderAttributeControl({
                    name,
                    config,
                    attributes: state,
                    setAttributes: (next) => {
                        Object.assign(state, next);
                        changes.push(next);
                        render();
                    },
                }) as any,
            );
        });
    }

    render();

    return { state, changes };
}

function click(element: Element | null) {
    expect(element).not.toBeNull();

    flushSync(() => {
        (element as HTMLElement).dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
    });
}

describe('basic controls', () => {
    it('humanizes labels', () => {
        mount('heroTitle', { type: 'string' }, '');

        expect(container.textContent).toContain('Hero Title');
    });

    it('renders string, textarea, number, boolean and enum controls', () => {
        for (const [name, config] of [
            ['title', { type: 'string' }],
            ['bio', { type: 'textarea' }],
            ['count', { type: 'number' }],
            ['visible', { type: 'boolean' }],
            ['size', { type: 'string', enum: ['sm', 'lg'] }],
        ] as [string, BlockAttributeConfig][]) {
            flushSync(() => {
                root.render(null as any);
            });

            mount(name, config, undefined);

            expect(
                container.querySelector(`.${DEFAULT_PREFIX}-wp-field`),
            ).not.toBeNull();
        }
    });

    it('renders an image control for image-like names', () => {
        mount(
            'heroImage',
            { type: 'string' },
            'https://example.com/a.png',
        );

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__preview`),
        ).not.toBeNull();

        expect(container.textContent).toContain('Replace image');
    });

    it('renders an image control for a type "image" prop, whatever its name', () => {
        mount(
            'cover',
            { type: 'image' },
            'https://example.com/a.png',
        );

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__preview`),
        ).not.toBeNull();

        expect(container.textContent).toContain('Replace image');
    });

    it('does not render an image control for an untagged plain string', () => {
        mount('cover', { type: 'string' }, '');

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__actions`),
        ).toBeNull();
    });

    it('skips the name-based guess for a "plain" string prop', () => {
        mount(
            'iframeSrc',
            { type: 'string', plain: true },
            'https://example.com/embed',
        );

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__actions`),
        ).toBeNull();
        expect(container.textContent).not.toContain('Replace image');

        mount('accentColor', { type: 'string', plain: true }, 'primary');

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-color__input`),
        ).toBeNull();
    });

    it('renders a color control for a type "color" prop, whatever its name', () => {
        mount('accent', { type: 'color' }, '#ff0000');

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-color__input`),
        ).not.toBeNull();
    });

    describe('color control', () => {
        const swatchSelector = `.${DEFAULT_PREFIX}-wp-color__swatch`;
        const fillSelector = `.${DEFAULT_PREFIX}-wp-color__fill`;
        const clearSelector = `.${DEFAULT_PREFIX}-wp-color__clear`;

        it('shows a round swatch filled with the current color', () => {
            mount('accent', { type: 'color' }, '#cd0e0e');

            const swatch = container.querySelector(swatchSelector);
            const fill = container.querySelector(fillSelector) as HTMLElement;

            expect(swatch).not.toBeNull();
            expect(swatch?.classList.contains('is-empty')).toBe(false);
            expect(fill.style.backgroundColor).not.toBe('');
        });

        it('marks the swatch as empty when there is no color', () => {
            mount('accent', { type: 'color' }, '');

            const swatch = container.querySelector(swatchSelector);
            const fill = container.querySelector(fillSelector) as HTMLElement;

            expect(swatch?.classList.contains('is-empty')).toBe(true);
            expect(fill.style.backgroundColor).toBe('');
            expect(container.querySelector(clearSelector)).toBeNull();
        });

        it('keeps a text field for values the picker cannot express', () => {
            mount('accent', { type: 'color' }, 'var(--accent)');

            const input = container.querySelector(
                `.${DEFAULT_PREFIX}-wp-color__input input`,
            ) as HTMLInputElement;

            expect(input.value).toBe('var(--accent)');
        });

        it('clears the color with the clear button', () => {
            const { changes } = mount('accent', { type: 'color' }, '#cd0e0e');

            click(container.querySelector(clearSelector));

            expect(changes).toEqual([{ accent: '' }]);
            expect(container.querySelector(clearSelector)).toBeNull();
        });

        it('applies to every item of a color array', () => {
            mount(
                'palette',
                { type: 'array', items: { type: 'color' } },
                ['#cd0e0e'],
            );

            click(
                container.querySelector(
                    `.${DEFAULT_PREFIX}-wp-array-item__toggle`,
                ),
            );

            expect(container.querySelector(swatchSelector)).not.toBeNull();
        });
    });

    it('renders image controls for the items of an image array', () => {
        mount(
            'gallery',
            { type: 'array', items: { type: 'image' } },
            ['https://example.com/a.png'],
        );

        // Items of this kind are collapsible cards; open the first one.
        click(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item__toggle`,
            ),
        );

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__preview`),
        ).not.toBeNull();
    });

    it('renders a color control for color-like names', () => {
        mount('accentColor', { type: 'string' }, '#ff0000');

        expect(container.textContent).toContain('Accent Color');
    });

    it('shows Reset for optional values and clears them', () => {
        const { state } = mount(
            'subtitle',
            { type: 'string', optional: true },
            'Hi',
        );

        click(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-optional__reset`,
            ),
        );

        expect(state.subtitle).toBeUndefined();
    });

    it('edits union types as JSON', () => {
        mount('value', { type: ['string', 'number'] }, 5);

        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-json textarea`),
        ).not.toBeNull();
    });
});

describe('array control', () => {
    const config: BlockAttributeConfig = {
        type: 'array',
        default: [],
        items: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                price: { type: 'number' },
            },
        },
    };

    it('adds an item with default values and opens it', () => {
        const { state } = mount('plans', config, []);

        expect(container.textContent).toContain('No items yet.');

        click(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array__add`,
            ),
        );

        expect(state.plans).toEqual([
            { name: '', price: 0 },
        ]);

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item.is-open`,
            ),
        ).not.toBeNull();
    });

    it('shows a summary in the collapsed header', () => {
        mount(
            'plans',
            config,
            [{ name: 'Basic plan', price: 9 }],
        );

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item__summary`,
            )?.textContent,
        ).toBe('Basic plan');
    });

    it('moves and removes items', () => {
        const { state } = mount('plans', config, [
            { name: 'A', price: 1 },
            { name: 'B', price: 2 },
        ]);

        const actions = () => Array.from(
            container.querySelectorAll(
                `.${DEFAULT_PREFIX}-wp-array-item__action`,
            ),
        );

        // Item 1: up (disabled), down, remove.
        // Item 2: up, down (disabled), remove.
        click(actions()[1]);

        expect(
            (state.plans as any[]).map((item) => item.name),
        ).toEqual(['B', 'A']);

        click(actions()[2]);

        expect(
            (state.plans as any[]).map((item) => item.name),
        ).toEqual(['A']);
    });

    it('edits short values inline without cards', () => {
        const { state } = mount(
            'tags',
            {
                type: 'array',
                default: [],
                items: { type: 'string' },
            },
            ['a', 'b'],
        );

        expect(
            container.querySelectorAll(
                `.${DEFAULT_PREFIX}-wp-array-row`,
            ).length,
        ).toBe(2);

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item`,
            ),
        ).toBeNull();

        click(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array__add`,
            ),
        );

        expect(state.tags).toEqual(['a', 'b', '']);
    });
});

describe('html control (mini editor)', () => {
    it('renders the toolbar and loads the value in visual mode', () => {
        mount(
            'children',
            { type: 'html' },
            '<p>Hello <strong>world</strong></p>',
        );

        const content = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-html__content`,
        );

        expect(container.textContent).toContain('Content');

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-html__toolbar`,
            ),
        ).not.toBeNull();

        expect(content?.innerHTML).toBe(
            '<p>Hello <strong>world</strong></p>',
        );
    });

    it('does not run scripts or handlers from stored content', () => {
        mount(
            'children',
            { type: 'html' },
            '<img src="x" onerror="window.__pwned=1"><script>window.__pwned=1</script>',
        );

        const content = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-html__content`,
        );

        expect(content?.innerHTML).not.toContain('onerror');
        expect(content?.innerHTML).not.toContain('script');

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-html__notice`,
            ),
        ).not.toBeNull();

        expect((window as any).__pwned).toBeUndefined();
    });

    it('emits HTML when the visual content changes', () => {
        const { state } = mount(
            'children',
            { type: 'html' },
            '<p>Hi</p>',
        );

        const content = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-html__content`,
        ) as HTMLElement;

        content.innerHTML = '<p>Hi there</p>';

        flushSync(() => {
            content.dispatchEvent(
                new Event('input', { bubbles: true }),
            );
        });

        expect(state.children).toBe('<p>Hi there</p>');
    });

    it('switches to HTML mode and back, keeping edits', () => {
        const { state } = mount(
            'children',
            { type: 'html' },
            '<p>Hi</p>',
        );

        const modeButton = (label: string) => container.querySelector(
            `.${DEFAULT_PREFIX}-wp-html__toolbar button[aria-label="${label}"]`,
        );

        click(modeButton('HTML'));

        const textarea = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-html__code textarea`,
        ) as HTMLTextAreaElement;

        expect(textarea.value).toBe('<p>Hi</p>');

        const setter = Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            'value',
        )!.set!;

        flushSync(() => {
            setter.call(textarea, '<h2>Edited</h2>');

            textarea.dispatchEvent(
                new Event('input', { bubbles: true }),
            );
        });

        expect(state.children).toBe('<h2>Edited</h2>');

        click(modeButton('Visual'));

        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-html__content`,
            )?.innerHTML,
        ).toBe('<h2>Edited</h2>');
    });

    it('runs toolbar commands through execCommand', () => {
        mount(
            'children',
            { type: 'html' },
            '<p>Hi</p>',
        );

        const exec = vi.fn(() => true);

        (document as any).execCommand = exec;

        const bold = Array.from(
            container.querySelectorAll(
                `.${DEFAULT_PREFIX}-wp-html__toolbar button`,
            ),
        ).find((button) => button.textContent === 'B');

        click(bold ?? null);

        expect(exec).toHaveBeenCalledWith(
            'bold',
            false,
            undefined,
        );
    });
});
