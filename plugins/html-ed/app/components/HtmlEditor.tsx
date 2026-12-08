import { useEffect, useRef, useState } from 'preact/hooks';

import type {
    StringFieldProps,
} from '../../../../core/utils/types.ts';

import {
    isUnsafeUrl,
    sanitizeHtml,
} from '../../../../core/block-editor/html-sanitize.ts';

import { escapeHtml } from '../../../../core/utils/helper.ts';

/**
 * Mini HTML editor for `html` attributes (e.g. `children`).
 *
 * - Visual: a small contentEditable editor with a toolbar (bold, italic,
 *   underline, text / highlight color, H2, H3, lists, link, clear).
 * - HTML: the raw source in a monospaced textarea.
 *
 * Same behavior as the WordPress block editor's MiniHtmlEditor
 * (plugins/wp-blocks/editor-controls/html-editor.ts); both share
 * `sanitizeHtml()`. Only this file knows about Preact.
 */

interface ActiveState {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    ul?: boolean;
    ol?: boolean;
    h2?: boolean;
    h3?: boolean;
}

type Mode = 'visual' | 'html';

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
        if (current.nodeType === 1 && (current as Element).tagName === 'A') {
            return current as HTMLAnchorElement;
        }

        current = current.parentNode;
    }

    return null;
}

/** Keep the selection inside the editor when a toolbar button is pressed. */
const keepSelection = (event: Event) => event.preventDefault();

function HtmlEditor({ label, value, onChange }: StringFieldProps) {
    const [mode, setMode] = useState<Mode>('visual');
    const [active, setActive] = useState<ActiveState>({});
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [textColor, setTextColor] = useState('#333333');
    const [highlightColor, setHighlightColor] = useState('#ffff00');

    const editorRef = useRef<HTMLDivElement | null>(null);

    // The last HTML this editor emitted: tells "I typed" from "changed outside".
    const lastValue = useRef(value);
    const savedRange = useRef<Range | null>(null);

    const hidesCode = sanitizeHtml(value).changed;

    // Push the value into the element only when it did not come from it,
    // otherwise the caret would jump on every keystroke.
    useEffect(() => {
        const element = editorRef.current;

        if (mode !== 'visual' || !element) {
            return;
        }

        if (element.dataset.ready === '1' && value === lastValue.current) {
            return;
        }

        element.innerHTML = sanitizeHtml(value).html;
        element.dataset.ready = '1';
        lastValue.current = value;
    }, [mode, value]);

    // Track the selection: active buttons, and restoring it after the
    // focus moved to the link field or a color picker.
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
                !selection
                || selection.rangeCount === 0
                || !element.contains(selection.anchorNode)
            ) {
                return;
            }

            savedRange.current = selection.getRangeAt(0).cloneRange();

            const next = readActiveState(doc);

            setActive((previous) => (
                sameState(previous, next) ? previous : next
            ));
        };

        doc.addEventListener('selectionchange', handleSelectionChange);

        return () => {
            doc.removeEventListener('selectionchange', handleSelectionChange);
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

    function focusEditor(): HTMLDivElement | null {
        const element = editorRef.current;

        if (!element) {
            return null;
        }

        element.focus();

        const range = savedRange.current;
        const selection = element.ownerDocument.getSelection();

        if (range && selection) {
            selection.removeAllRanges();
            selection.addRange(range);
        }

        return element;
    }

    function run(command: string, argument?: string) {
        const element = focusEditor();

        if (!element) {
            return;
        }

        element.ownerDocument.execCommand(command, false, argument);

        emit();
        setActive(readActiveState(element.ownerDocument));
    }

    function toggleBlock(tag: 'h2' | 'h3') {
        const element = focusEditor();

        if (element) {
            run(
                'formatBlock',
                queryBlock(element.ownerDocument) === tag ? '<p>' : `<${tag}>`,
            );
        }
    }

    function applyColor(command: 'foreColor' | 'hiliteColor', color: string) {
        const element = focusEditor();

        if (!element) {
            return;
        }

        element.ownerDocument.execCommand(command, false, color);

        if (command === 'foreColor') {
            setTextColor(color);
        } else {
            setHighlightColor(color);
        }

        emit();
    }

    function openLink() {
        const anchor = findAnchor(savedRange.current?.startContainer);

        setLinkUrl(anchor?.getAttribute('href') ?? '');
        setLinkOpen(!linkOpen);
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

    function handlePaste(event: ClipboardEvent) {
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

    function button(
        text: string,
        title: string,
        onClick: () => void,
        pressed = false,
        style?: string,
    ) {
        return (
            <button
                type="button"
                class={`ed-html-button${pressed ? ' is-pressed' : ''}`}
                title={title}
                aria-label={title}
                aria-pressed={pressed}
                style={style}
                onMouseDown={keepSelection}
                onClick={onClick}
            >
                {text}
            </button>
        );
    }

    return (
        <div class="ed-html">
            <div class="ed-html-toolbar">
                {mode === 'visual' && (
                    <>
                        {button('B', 'Bold', () => run('bold'), active.bold, 'font-weight:700')}
                        {button('I', 'Italic', () => run('italic'), active.italic, 'font-style:italic')}
                        {button('U', 'Underline', () => run('underline'), active.underline, 'text-decoration:underline')}

                        <label
                            class="ed-html-button ed-html-color"
                            title="Text color"
                            onMouseDown={keepSelection}
                        >
                            <span style={`color:${textColor};border-bottom:3px solid ${textColor}`}>A</span>
                            <input
                                type="color"
                                value={textColor}
                                onInput={(event) => applyColor('foreColor', event.currentTarget.value)}
                            />
                        </label>

                        <label
                            class="ed-html-button ed-html-color"
                            title="Highlight color"
                            onMouseDown={keepSelection}
                        >
                            <span style={`color:#333;background:${highlightColor}`}>▰</span>
                            <input
                                type="color"
                                value={highlightColor}
                                onInput={(event) => applyColor('hiliteColor', event.currentTarget.value)}
                            />
                        </label>

                        <span class="ed-html-separator" />
                        {button('H2', 'Heading 2', () => toggleBlock('h2'), active.h2)}
                        {button('H3', 'Heading 3', () => toggleBlock('h3'), active.h3)}
                        <span class="ed-html-separator" />
                        {button('•', 'Bulleted list', () => run('insertUnorderedList'), active.ul)}
                        {button('1.', 'Numbered list', () => run('insertOrderedList'), active.ol)}
                        <span class="ed-html-separator" />
                        {button('↗', 'Insert link', openLink, linkOpen)}
                        {button('T×', 'Clear formatting', () => run('removeFormat'))}
                    </>
                )}

                <span class="ed-html-spacer" />
                <button
                    type="button"
                    class={`ed-html-button${mode === 'visual' ? ' is-pressed' : ''}`}
                    onClick={() => setMode('visual')}
                >
                    Visual
                </button>
                <button
                    type="button"
                    class={`ed-html-button${mode === 'html' ? ' is-pressed' : ''}`}
                    title="HTML source"
                    onClick={() => setMode('html')}
                >
                    {'</>'}
                </button>
            </div>

            {mode === 'visual' && linkOpen && (
                <div class="ed-html-link">
                    <input
                        class="ed-control-input"
                        type="text"
                        placeholder="https://…"
                        value={linkUrl}
                        onInput={(event) => setLinkUrl(event.currentTarget.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                applyLink();
                            }
                        }}
                    />
                    <button type="button" class="ed-html-button is-pressed" onClick={applyLink}>
                        Apply
                    </button>
                    <button
                        type="button"
                        class="ed-html-button"
                        onMouseDown={keepSelection}
                        onClick={() => {
                            run('unlink');
                            setLinkOpen(false);
                        }}
                    >
                        Unlink
                    </button>
                </div>
            )}

            {mode === 'visual' ? (
                <div
                    ref={editorRef}
                    class="ed-html-content"
                    contentEditable
                    role="textbox"
                    aria-multiline="true"
                    aria-label={label}
                    data-placeholder="Write something…"
                    onInput={emit}
                    onBlur={emit}
                    onPaste={handlePaste}
                />
            ) : (
                <textarea
                    class="ed-control-input ed-control-textarea ed-html-code"
                    rows={8}
                    value={value}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
            )}

            {mode === 'visual' && hidesCode && (
                <p class="ed-control-help">
                    Scripts, styles or inline handlers are hidden in the visual
                    editor. Use HTML mode to keep the original code.
                </p>
            )}
        </div>
    );
}

export default HtmlEditor;
