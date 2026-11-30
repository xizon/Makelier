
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
import { toSvgPreviewSrc } from '../../core/export/wordpress/editor-controls/field-controls.ts';

import {
    createRoot,
    flushSync,
} from '@wordpress/element';

import {
    createBlockEdit,
    renderAttributeControl,
} from '../../core/export/wordpress/editor-generator.ts';
import { createElement } from '@wordpress/element';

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

describe('video control', () => {
    it('renders a video preview and a replace button for a value', () => {
        mount('clip', { type: 'video' }, 'https://example.com/a.mp4');

        const video = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-video__preview`,
        );

        expect(video?.tagName).toBe('VIDEO');
        expect(container.textContent).toContain('Replace video');
        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-image__preview`),
        ).toBeNull();
    });

    it('shows a select button and no preview when empty', () => {
        mount('clip', { type: 'video' }, '');

        expect(container.textContent).toContain('Select video');
        expect(
            container.querySelector(`.${DEFAULT_PREFIX}-wp-video__preview`),
        ).toBeNull();
    });
});

describe('number bounds', () => {
    it('passes min, max and step to the number field', () => {
        mount(
            'columns',
            { type: 'number', min: 1, max: 12, step: 1 },
            4,
        );

        const input = container.querySelector(
            'input[type="number"]',
        ) as HTMLInputElement;

        expect(input.getAttribute('min')).toBe('1');
        expect(input.getAttribute('max')).toBe('12');
        expect(input.getAttribute('step')).toBe('1');
    });

    it('clamps an out-of-range value when the field loses focus', () => {
        const { changes } = mount(
            'columns',
            { type: 'number', min: 1, max: 12 },
            99,
        );

        const input = container.querySelector(
            'input[type="number"]',
        ) as HTMLInputElement;

        flushSync(() => {
            input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        });

        expect(changes).toEqual([{ columns: 12 }]);
    });

    it('leaves an in-range value alone on blur', () => {
        const { changes } = mount(
            'columns',
            { type: 'number', min: 1, max: 12 },
            4,
        );

        const input = container.querySelector(
            'input[type="number"]',
        ) as HTMLInputElement;

        flushSync(() => {
            input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        });

        expect(changes).toEqual([]);
    });
});

describe('range control', () => {
    it('renders a slider with its bounds', () => {
        mount(
            'overlay',
            { type: 'number', control: 'range', min: 0, max: 1, step: 0.1 },
            0.5,
        );

        const slider = container.querySelector(
            'input[type="range"]',
        ) as HTMLInputElement;

        expect(slider).not.toBeNull();
        expect(slider.getAttribute('min')).toBe('0');
        expect(slider.getAttribute('max')).toBe('1');
    });

    it('falls back to a number field without bounds', () => {
        mount('overlay', { type: 'number', control: 'range' }, 0.5);

        expect(container.querySelector('input[type="range"]')).toBeNull();
        expect(container.querySelector('input[type="number"]')).not.toBeNull();
    });

    it('is not rendered inline inside arrays', () => {
        mount(
            'weights',
            {
                type: 'array',
                items: { type: 'number', control: 'range', min: 0, max: 10 },
            },
            [3],
        );

        // A card with a toggle, not an inline row.
        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item__toggle`,
            ),
        ).not.toBeNull();
    });
});

describe('radio control', () => {
    const align: BlockAttributeConfig = {
        type: 'string',
        enum: ['left', 'center', 'right'],
        control: 'radio',
    };

    it('renders one radio per option instead of a select', () => {
        mount('align', align, 'center');

        const radios = container.querySelectorAll('input[type="radio"]');

        expect(radios).toHaveLength(3);
        expect(container.querySelector('select')).toBeNull();
        expect((radios[1] as HTMLInputElement).checked).toBe(true);
    });

    it('keeps the enum as a select without the radio variant', () => {
        mount('align', { type: 'string', enum: ['left', 'right'] }, 'left');

        expect(container.querySelector('select')).not.toBeNull();
        expect(container.querySelector('input[type="radio"]')).toBeNull();
    });

    it('returns the original value type when choosing an option', () => {
        const { changes } = mount(
            'columns',
            { type: 'number', enum: [2, 3, 4], control: 'radio' },
            2,
        );

        click(container.querySelectorAll('input[type="radio"]')[2]);

        expect(changes).toEqual([{ columns: 4 }]);
    });
});

describe('checkbox control', () => {
    it('renders a checkbox instead of a toggle', () => {
        mount('agree', { type: 'boolean', control: 'checkbox' }, true);

        const checkbox = container.querySelector(
            'input[type="checkbox"]',
        ) as HTMLInputElement;

        expect(checkbox.checked).toBe(true);
        expect(
            container.querySelector('.components-form-toggle'),
        ).toBeNull();
    });

    it('keeps the toggle for a plain boolean', () => {
        mount('agree', { type: 'boolean' }, false);

        expect(
            container.querySelector('.components-form-toggle'),
        ).not.toBeNull();
    });

    it('reports changes as booleans', () => {
        const { changes } = mount(
            'agree',
            { type: 'boolean', control: 'checkbox' },
            false,
        );

        click(container.querySelector('input[type="checkbox"]'));

        expect(changes).toEqual([{ agree: true }]);
    });
});

describe('icon control', () => {
    const svg = '<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4 2 7-6.5-4-6.5 4 2-7L2 9h7z"/></svg>';
    const previewSelector = `.${DEFAULT_PREFIX}-wp-icon__preview`;
    const clearSelector = `.${DEFAULT_PREFIX}-wp-icon__clear`;

    it('renders a one-line textarea, not an input', () => {
        mount('icon', { type: 'icon' }, svg);

        const textarea = container.querySelector(
            `.${DEFAULT_PREFIX}-wp-icon__input textarea`,
        ) as HTMLTextAreaElement;

        expect(textarea).not.toBeNull();
        expect(textarea.getAttribute('rows')).toBe('1');
        expect(textarea.getAttribute('wrap')).toBe('off');
        expect(textarea.value).toBe(svg);
        expect(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-icon__input input`,
            ),
        ).toBeNull();
    });

    it('previews a pasted SVG through an image', () => {
        mount('icon', { type: 'icon' }, svg);

        const preview = container.querySelector(previewSelector);
        const img = preview?.querySelector('img');

        expect(preview?.classList.contains('is-empty')).toBe(false);
        expect(img?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    });

    it('shows an empty tile and no clear button without a value', () => {
        mount('icon', { type: 'icon' }, '');

        const preview = container.querySelector(previewSelector);

        expect(preview?.classList.contains('is-empty')).toBe(true);
        expect(preview?.querySelector('img')).toBeNull();
        expect(container.querySelector(clearSelector)).toBeNull();
    });

    it('shows an empty tile for text that is not a complete SVG', () => {
        mount('icon', { type: 'icon' }, '<svg viewBox="0 0 1 1">');

        const preview = container.querySelector(previewSelector);

        expect(preview?.classList.contains('is-empty')).toBe(true);
        expect(preview?.querySelector('img')).toBeNull();
    });

    it('clears the value with the clear button', () => {
        const { changes } = mount('icon', { type: 'icon' }, svg);

        click(container.querySelector(clearSelector));

        expect(changes).toEqual([{ icon: '' }]);
    });

    it('is a card, not an inline row, inside arrays', () => {
        mount(
            'icons',
            { type: 'array', items: { type: 'icon' } },
            [svg],
        );

        click(
            container.querySelector(
                `.${DEFAULT_PREFIX}-wp-array-item__toggle`,
            ),
        );

        expect(container.querySelector(previewSelector)).not.toBeNull();
    });
});

describe('toSvgPreviewSrc', () => {
    const decode = (src: string | null) => decodeURIComponent(
        (src ?? '').replace('data:image/svg+xml;charset=utf-8,', ''),
    );

    it('adds the missing xmlns that a standalone image needs', () => {
        const src = toSvgPreviewSrc('<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>');

        expect(decode(src)).toBe(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0"/></svg>',
        );
    });

    it('does not add a second xmlns', () => {
        const markup = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';

        expect(decode(toSvgPreviewSrc(markup))).toBe(markup);
    });

    it('accepts surrounding whitespace and line breaks', () => {
        const src = toSvgPreviewSrc('\n  <svg width="8" height="8">\n<g/>\n</svg>\n ');

        expect(src).not.toBeNull();
        expect(decode(src).startsWith('<svg')).toBe(true);
    });

    it('returns null for anything that is not a complete svg element', () => {
        expect(toSvgPreviewSrc('')).toBeNull();
        expect(toSvgPreviewSrc('star')).toBeNull();
        expect(toSvgPreviewSrc('https://example.com/a.svg')).toBeNull();
        expect(toSvgPreviewSrc('<svg viewBox="0 0 1 1">')).toBeNull();
        expect(toSvgPreviewSrc('<div><svg></svg></div>')).toBeNull();
    });
});

describe('label and help', () => {
    const helpSelector = `.${DEFAULT_PREFIX}-wp-help`;
    const helpedSelector = `.${DEFAULT_PREFIX}-wp-helped`;

    it('uses the label from @label instead of the one made from the name', () => {
        mount('heroPicture', { type: 'image', label: 'Select Your Image' }, '');

        expect(container.textContent).toContain('Select Your Image');
        expect(container.textContent).not.toContain('Hero Picture');
    });

    it('still makes a label from the name when there is none', () => {
        mount('heroPicture', { type: 'image' }, '');

        expect(container.textContent).toContain('Hero Picture');
    });

    it('shows the help text below a field', () => {
        mount(
            'title',
            { type: 'string', help: 'Keep it short.' },
            'Hello',
        );

        const helped = container.querySelector(helpedSelector);
        const help = container.querySelector(helpSelector);

        expect(help?.textContent).toBe('Keep it short.');
        expect(helped?.lastElementChild).toBe(help);
    });

    it('shows the help text above an array', () => {
        mount(
            'gallery',
            {
                type: 'array',
                help: 'Add as many as you like.',
                items: { type: 'string' },
            },
            ['a'],
        );

        const helped = container.querySelector(helpedSelector);
        const help = container.querySelector(helpSelector);

        expect(help?.textContent).toBe('Add as many as you like.');
        expect(helped?.firstElementChild).toBe(help);
    });

    it('works for every kind of control', () => {
        const configs: Array<[string, BlockAttributeConfig, unknown]> = [
            ['a', { type: 'number', help: 'h' }, 1],
            ['b', { type: 'boolean', help: 'h' }, true],
            ['c', { type: 'string', enum: ['x', 'y'], help: 'h' }, 'x'],
            ['d', { type: 'string', enum: ['x', 'y'], control: 'radio', help: 'h' }, 'x'],
            ['e', { type: 'image', help: 'h' }, ''],
            ['f', { type: 'color', help: 'h' }, ''],
            ['g', { type: 'icon', help: 'h' }, ''],
            ['h', { type: 'number', control: 'range', min: 0, max: 5, help: 'h' }, 2],
            ['i', { type: 'html', help: 'h' }, ''],
        ];

        for (const [name, config, value] of configs) {
            mount(name, config, value);

            expect(
                container.querySelectorAll(helpSelector),
                `help for ${name}`,
            ).toHaveLength(1);
        }
    });

    it('shows no help element without help text', () => {
        mount('title', { type: 'string' }, 'Hello');

        expect(container.querySelector(helpSelector)).toBeNull();
        expect(container.querySelector(helpedSelector)).toBeNull();
    });

    it('does not show help for the compact items of an array', () => {
        mount(
            'tags',
            {
                type: 'array',
                items: { type: 'string', help: 'item help' },
            },
            ['a', 'b'],
        );

        expect(container.textContent).not.toContain('item help');
    });

    it('keeps the reset link of an optional prop next to its help', () => {
        mount(
            'title',
            { type: 'string', optional: true, help: 'Keep it short.' },
            'Hello',
        );

        expect(container.textContent).toContain('Reset');
        expect(container.querySelector(helpSelector)?.textContent).toBe('Keep it short.');
    });

    it('uses @label as the title of the sidebar panel of an array or object', () => {
        const Edit = createBlockEdit(
            {
                name: 'x/test',
                attributes: {
                    gallery: {
                        type: 'array',
                        label: 'Photo gallery',
                        items: { type: 'string' },
                    },
                    heroSettings: {
                        type: 'object',
                        properties: { a: { type: 'string' } },
                    },
                },
            },
            () => null,
        );

        flushSync(() => {
            root.render(
                createElement(Edit, {
                    attributes: { gallery: ['a'], heroSettings: {} },
                    setAttributes: () => {},
                }),
            );
        });

        const titles = Array.from(
            container.querySelectorAll('.components-panel__body-title'),
        ).map((node) => node.textContent);

        expect(titles).toContain('Photo gallery (1)');
        // No @label: the title still comes from the prop name.
        expect(titles).toContain('Hero Settings');
    });
});

