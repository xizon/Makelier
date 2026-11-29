import {
    createElement,
    useEffect,
    useRef,
    useState,
} from '@wordpress/element';

import {
    BaseControl,
    Button,
    TextControl,
    TextareaControl,
    ColorPicker,
    Popover,
} from '@wordpress/components';


import { DEFAULT_PREFIX } from '../../../utils/const.ts';

/**
 * Mini HTML editor used for `html` attributes (e.g. `children`).
 *
 * - Visual mode: a small contentEditable editor with a toolbar
 *   (bold, italic, underline, headings, lists, link, clear formatting).
 * - HTML mode: the raw source in a monospaced textarea.
 *
 * It only depends on `@wordpress/element` and `@wordpress/components`,
 * which WordPress provides at runtime, so nothing extra is bundled.
 */

/* ------------------------------------------------------------------ */
/* Sanitizing                                                          */
/* ------------------------------------------------------------------ */

const BLOCKED_TAGS = [
    'script',
    'style',
    'object',
    'embed',
    'applet',
    'frame',
    'frameset',
    'meta',
    'link',
    'base',
].join(',');

const URL_ATTRIBUTES = new Set([
    'href',
    'src',
    'xlink:href',
    'action',
    'formaction',
]);

const PRESENTATION_ATTRIBUTES = new Set([
    'style',
    'class',
    'id',
]);

export interface SanitizeResult {
    html: string;

    /** True when something was removed (scripts, inline handlers ...). */
    changed: boolean;
}

/**
 * Remove everything from an HTML string that could run code
 * inside the WordPress admin: script-like elements, inline event
 * handlers, `srcdoc` and `javascript:` URLs.
 *
 * `stripPresentation` additionally drops `style`, `class` and `id`
 * attributes; it is used for pasted content (Word, web pages ...).
 */
export function sanitizeHtml(
    html: string,
    options: { stripPresentation?: boolean } = {},
): SanitizeResult {
    if (typeof DOMParser === 'undefined') {
        return { html, changed: false };
    }

    const doc = new DOMParser().parseFromString(
        `<!doctype html><body>${html}`,
        'text/html',
    );

    let changed = false;

    doc.body.querySelectorAll(BLOCKED_TAGS).forEach((element) => {
        element.remove();
        changed = true;
    });

    doc.body.querySelectorAll('*').forEach((element) => {
        for (const attribute of Array.from(element.attributes)) {
            const name = attribute.name.toLowerCase();

            const compactValue = attribute.value
                // eslint-disable-next-line no-control-regex
                .replace(/[\u0000-\u0020]/g, '')
                .toLowerCase();

            const unsafe =
                name.startsWith('on') ||
                name === 'srcdoc' ||
                (
                    URL_ATTRIBUTES.has(name) &&
                    /^(javascript|vbscript):/.test(compactValue)
                );

            if (unsafe) {
                element.removeAttribute(attribute.name);
                changed = true;
                continue;
            }

            if (
                options.stripPresentation &&
                PRESENTATION_ATTRIBUTES.has(name)
            ) {
                element.removeAttribute(attribute.name);
            }
        }
    });

    return {
        html: doc.body.innerHTML,
        changed,
    };
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function isUnsafeUrl(url: string): boolean {
    return /^(javascript|vbscript):/i.test(
        // eslint-disable-next-line no-control-regex
        url.replace(/[\u0000-\u0020]/g, ''),
    );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface ActiveState {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    ul?: boolean;
    ol?: boolean;
    h2?: boolean;
    h3?: boolean;
}

function queryState(doc: Document, command: string): boolean {
    try {
        return doc.queryCommandState(command);
    } catch {
        return false;
    }
}

function queryBlock(doc: Document): string {
    try {
        return String(doc.queryCommandValue('formatBlock'))
            .toLowerCase()
            .replace(/[<>]/g, '');
    } catch {
        return '';
    }
}

function readActiveState(doc: Document): ActiveState {
    const block = queryBlock(doc);

    return {
        bold: queryState(doc, 'bold'),
        italic: queryState(doc, 'italic'),
        underline: queryState(doc, 'underline'),
        ul: queryState(doc, 'insertUnorderedList'),
        ol: queryState(doc, 'insertOrderedList'),
        h2: block === 'h2',
        h3: block === 'h3',
    };
}

function sameState(a: ActiveState, b: ActiveState): boolean {
    return (Object.keys(b) as (keyof ActiveState)[])
        .every((key) => a[key] === b[key]);
}

function findAnchor(node: Node | null | undefined): HTMLAnchorElement | null {
    let current: Node | null | undefined = node;

    while (current) {
        if (
            current.nodeType === 1 &&
            (current as Element).tagName === 'A'
        ) {
            return current as HTMLAnchorElement;
        }

        current = current.parentNode;
    }

    return null;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type Mode = 'visual' | 'html';

export interface MiniHtmlEditorProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
}

export function MiniHtmlEditor({
    label,
    value,
    onChange,
}: MiniHtmlEditorProps) {
    const [mode, setMode] = useState<Mode>('visual');
    const [active, setActive] = useState<ActiveState>({});
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [colorType, setColorType] = useState<'text' | 'highlight' | null>(null);
    const [textColor, setTextColor] = useState('#333333');
    const [highlightColor, setHighlightColor] = useState('#ffff00');


    const trimmed = sanitizeHtml(value).changed;

    const editorRef = useRef<HTMLDivElement | null>(null);

    // The last HTML string this editor emitted. Used to tell
    // "the value changed because I typed" from "changed from outside".
    const lastValue = useRef(value);

    const savedRange = useRef<Range | null>(null);

    /**
     * Push the attribute value into the contentEditable element
     * only when it did not originate from the element itself,
     * otherwise the caret would jump on every keystroke.
     */
    useEffect(() => {
        const element = editorRef.current;

        if (mode !== 'visual' || !element) {
            return;
        }

        if (
            element.dataset.ready === '1' &&
            value === lastValue.current
        ) {
            return;
        }

        const result = sanitizeHtml(value);

        element.innerHTML = result.html;
        element.dataset.ready = '1';

        lastValue.current = value;

    }, [mode, value]);

    /**
     * Track the selection to highlight active toolbar buttons and to be
     * able to restore it after focus moved to the link input.
     */
    useEffect(() => {
        const element = editorRef.current;

        if (mode !== 'visual' || !element) {
            return;
        }

        const doc = element.ownerDocument;

        try {
            doc.execCommand('defaultParagraphSeparator', false, 'p');
            doc.execCommand('styleWithCSS', false, 'false');
        } catch {
            // Not supported: the browser default is fine.
        }

        const handleSelectionChange = () => {
            const selection = doc.getSelection();

            if (
                !selection ||
                selection.rangeCount === 0 ||
                !element.contains(selection.anchorNode)
            ) {
                return;
            }

            savedRange.current = selection.getRangeAt(0).cloneRange();

            const next = readActiveState(doc);

            setActive((previous: ActiveState) => (
                sameState(previous, next) ? previous : next
            ));
        };

        doc.addEventListener('selectionchange', handleSelectionChange);

        return () => {
            doc.removeEventListener(
                'selectionchange',
                handleSelectionChange,
            );
        };
    }, [mode]);

    function emit() {
        const element = editorRef.current;

        if (!element) {
            return;
        }

        let next = element.innerHTML;

        // Browsers leave a lone <br> behind after deleting everything.
        if (next.trim() === '' || next === '<br>') {
            next = '';
            element.innerHTML = '';
        }

        lastValue.current = next;

        onChange(next);
    }

    function restoreSelection() {
        const element = editorRef.current;
        const range = savedRange.current;

        if (!element || !range) {
            return;
        }

        const selection = element.ownerDocument.getSelection();

        if (!selection) {
            return;
        }

        selection.removeAllRanges();
        selection.addRange(range);
    }

    function run(command: string, argument?: string) {
        const element = editorRef.current;

        if (!element) {
            return;
        }

        element.focus();
        restoreSelection();

        element.ownerDocument.execCommand(command, false, argument);

        emit();

        setActive(readActiveState(element.ownerDocument));
    }

    function applyColor(color: string) {
        const element = editorRef.current;

        if (!element) {
            return;
        }

        element.focus();
        restoreSelection();

        const command = colorType === 'text'
            ? 'foreColor'
            : 'hiliteColor';

        element.ownerDocument.execCommand(
            command,
            false,
            color,
        );

        if (colorType === 'text') {
            setTextColor(color);
        } else {
            setHighlightColor(color);
        }

        emit();
        setColorType(null);
    }

    function toggleBlock(tag: 'h2' | 'h3') {
        const element = editorRef.current;

        if (!element) {
            return;
        }

        element.focus();
        restoreSelection();

        const current = queryBlock(element.ownerDocument);

        run('formatBlock', current === tag ? '<p>' : `<${tag}>`);
    }

    function openLink() {
        const anchor = findAnchor(savedRange.current?.startContainer);

        setLinkUrl(anchor?.getAttribute('href') ?? '');
        setLinkOpen(true);
    }

    function applyLink() {
        const url = linkUrl.trim();

        if (!url || isUnsafeUrl(url)) {
            return;
        }

        const range = savedRange.current;
        const anchor = findAnchor(range?.startContainer);

        if (anchor) {
            anchor.setAttribute('href', url);
            emit();
        } else if (range?.collapsed) {
            run(
                'insertHTML',
                `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`,
            );
        } else {
            run('createLink', url);
        }

        setLinkOpen(false);
    }

    function removeLink() {
        run('unlink');
        setLinkOpen(false);
    }

    function handlePaste(event: {
        clipboardData: DataTransfer | null;
        preventDefault: () => void;
    }) {
        const element = editorRef.current;

        if (!element) {
            return;
        }

        event.preventDefault();

        const doc = element.ownerDocument;
        const html = event.clipboardData?.getData('text/html');

        if (html) {
            doc.execCommand(
                'insertHTML',
                false,
                sanitizeHtml(html, { stripPresentation: true }).html,
            );
        } else {
            doc.execCommand(
                'insertText',
                false,
                event.clipboardData?.getData('text/plain') ?? '',
            );
        }

        emit();
    }

    /**
     * Keep the selection inside the editor when a toolbar button is clicked.
     */
    const keepSelection = (event: { preventDefault: () => void }) => {
        event.preventDefault();
    };

    function toolbarButton(
        text: string,
        title: string,
        onClick: () => void,
        pressed = false,
        extra: Record<string, unknown> = {},
    ) {
        return createElement(
            Button,
            {
                key: title,
                size: 'compact',
                label: title,
                isPressed: pressed,
                onMouseDown: keepSelection,
                onClick,
                ...extra,
            },
            text,
        );
    }

    function separator(key: string) {
        return createElement('span', {
            key,
            className: DEFAULT_PREFIX + '-wp-html__separator',
        });
    }

    const modeButtons = [
        createElement('span', {
            key: 'spacer',
            className: DEFAULT_PREFIX + '-wp-html__spacer',
        }),
        createElement(
            Button,
            {
                key: 'visual',
                size: 'compact',
                label: 'Visual',
                'aria-label': 'Visual',
                isPressed: mode === 'visual',
                onClick: () => setMode('visual'),
            },
            'Visual',
        ),
        createElement(
            Button,
            {
                key: 'html',
                size: 'compact',
                label: 'HTML',
                'aria-label': 'HTML',
                isPressed: mode === 'html',
                onClick: () => setMode('html'),
            },
            '</>',
        ),
    ];

    const formattingButtons = mode === 'visual'
        ? [
            toolbarButton('B', 'Bold', () => run('bold'), active.bold, {
                style: { fontWeight: 700 },
            }),
            toolbarButton('I', 'Italic', () => run('italic'), active.italic, {
                style: { fontStyle: 'italic' },
            }),
            toolbarButton('U', 'Underline', () => run('underline'), active.underline, {
                style: { textDecoration: 'underline' },
            }),

            toolbarButton(
                'A',
                'Text color',
                () => setColorType(colorType === 'text' ? null : 'text'),
                colorType === 'text',
                {
                    style: {
                        color: textColor,
                        fontWeight: 700,
                        borderBottom: `3px solid ${textColor}`,
                    },
                },
            ),

            toolbarButton(
                '▰',
                'Highlight color',
                () => setColorType(colorType === 'highlight' ? null : 'highlight'),
                colorType === 'highlight',
                {
                    style: {
                        color: '#333',
                        backgroundColor: highlightColor,
                    },
                },
            ),


            separator('s1'),
            toolbarButton('H2', 'Heading 2', () => toggleBlock('h2'), active.h2),
            toolbarButton('H3', 'Heading 3', () => toggleBlock('h3'), active.h3),
            separator('s2'),
            toolbarButton('•', 'Bulleted list', () => run('insertUnorderedList'), active.ul),
            toolbarButton('1.', 'Numbered list', () => run('insertOrderedList'), active.ol),
            separator('s3'),
            toolbarButton('↗', 'Insert link', openLink, linkOpen),
            toolbarButton('T×', 'Clear formatting', () => run('removeFormat')),
        ]
        : [];

    const linkRow = mode === 'visual' && linkOpen
        ? createElement(
            'div',
            { className: DEFAULT_PREFIX + '-wp-html__link' },
            createElement(TextControl, {
                label: 'Link URL',
                hideLabelFromVision: true,
                placeholder: 'https://…',
                value: linkUrl,
                onChange: setLinkUrl,
                onKeyDown: (event: { key: string; preventDefault: () => void }) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        applyLink();
                    }
                },
                __nextHasNoMarginBottom: true,
                __next40pxDefaultSize: true,
            }),
            createElement(
                Button,
                {
                    variant: 'primary',
                    size: 'compact',
                    onClick: applyLink,
                },
                'Apply',
            ),
            createElement(
                Button,
                {
                    variant: 'tertiary',
                    size: 'compact',
                    isDestructive: true,
                    onClick: removeLink,
                },
                'Unlink',
            ),
        )
        : null;


    const colorPicker = mode === 'visual' && colorType
        ? createElement(
            Popover,
            {
                placement: 'bottom-start',
                onClose: () => setColorType(null),
            },
            createElement(
                'div',
                {
                    onMouseDown: keepSelection,
                },
                createElement(ColorPicker, {
                    color: colorType === 'text'
                        ? textColor
                        : highlightColor,
                    enableAlpha: false,
                    onChange: applyColor,
                }),
            ),
        )
        : null;

    const notice = mode === 'visual' && trimmed
        ? createElement(
            'p',
            { className: DEFAULT_PREFIX + '-wp-html__notice' },
            'Scripts, styles or inline handlers are hidden in the visual editor. Use HTML mode to keep the original code.',
        )
        : null;

    const body = mode === 'visual'
        ? createElement('div', {
            ref: editorRef,
            className: DEFAULT_PREFIX + '-wp-html__content',
            contentEditable: true,
            suppressContentEditableWarning: true,
            role: 'textbox',
            'aria-multiline': true,
            'aria-label': label,
            'data-placeholder': 'Write something…',
            onInput: emit,
            onBlur: emit,
            onPaste: handlePaste,
        })
        : createElement(TextareaControl, {
            className: DEFAULT_PREFIX + '-wp-html__code',
            label,
            hideLabelFromVision: true,
            value,
            rows: 12,
            spellCheck: false,
            onChange: (next: string) => {
                lastValue.current = next;
                onChange(next);
            },
            __nextHasNoMarginBottom: true,
        });

    return createElement(
        BaseControl,
        {
            label,
            className: DEFAULT_PREFIX + '-wp-field',
            __nextHasNoMarginBottom: true,
        },
        createElement(
            'div',
            { className: DEFAULT_PREFIX + '-wp-html' },
            createElement(
                'div',
                { className: DEFAULT_PREFIX + '-wp-html__toolbar' },
                ...formattingButtons,
                ...modeButtons,
            ),
            linkRow,
            colorPicker,
            notice,
            body,
        ),
    );
}
