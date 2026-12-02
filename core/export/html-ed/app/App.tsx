
import { useEffect, useRef, useState } from 'preact/hooks';

import type {
    EditorProject,
    EditorPage,
    EditorBlockInstance,
} from '../project-loader.ts';

import type {
    AttributeValues,
} from '../../../utils/types.ts';

import AttributeInspector from './components/AttributeInspector.tsx';

import {
    findBlockElement,
    rerenderBlock,
    type BlockEditContext,
} from './utils/block-dom.ts';

import {
    getRuntime,
    mountBlockTree,
    unmountBlockTree,
    waitForRuntime,
} from './utils/runtime-bridge.ts';

import { buildEditedPageHtml } from './utils/save-page.ts';
import { pickSaveTarget } from './utils/save-file.ts';

import {
    countEdits,
    createSession,
    isUnchanged,
    restoreSession,
    type ProjectEdits,
} from './utils/session.ts';

import {
    connectAssetsFolder,
    getConnectedFolderName,
    isFolderAccessSupported,
} from './utils/upload.ts';

import {
    createScrollNavigation,
    type ScrollNavigation,
} from './utils/block-navigation.ts';

// Delay between the last keystroke and the Block being re-rendered.
const RENDER_DELAY = 250;

// Where the session of this Editor is kept between visits.
const SESSION_STORAGE_KEY =
    `makelier:html-ed:session:${window.location.pathname}`;

// Delay between the last edit and the session being stored.
const AUTOSAVE_DELAY = 500;

interface BlockLayout {
    /** Block IDs in document order. */
    order: string[];

    /** Nesting depth of each Block (0 = not inside another Block). */
    depth: Record<string, number>;
}

// Read the nesting of the Blocks from the preview document.
function readBlockLayout(doc: Document): BlockLayout {
    const order: string[] = [];
    const depth: Record<string, number> = {};

    for (const element of doc.querySelectorAll<HTMLElement>(
        '[data-block-id]',
    )) {
        const id = element.dataset.blockId ?? '';

        if (!id) {
            continue;
        }

        let level = 0;
        let parent = element.parentElement?.closest('[data-block-id]');

        while (parent) {
            level++;
            parent = parent.parentElement?.closest('[data-block-id]');
        }

        order.push(id);
        depth[id] = level;
    }

    return { order, depth };
}

interface Status {
    kind: 'info' | 'ok' | 'error';
    text: string;
}

function App() {
    const [project, setProject] = useState<EditorProject | null>(null);
    const [activePage, setActivePage] = useState<EditorPage | null>(null);
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

    // Edited attributes: page path -> Block ID -> attributes.
    // Block IDs are only unique within a page.
    const [edits, setEdits] = useState<ProjectEdits>({});
    const [layout, setLayout] = useState<BlockLayout | null>(null);
    const [status, setStatus] = useState<Status | null>(null);
    const [saving, setSaving] = useState(false);
    const [, setFolderVersion] = useState(0);
    const [error, setError] = useState('');

    const iframeRef = useRef<HTMLIFrameElement>(null);
    const navigationRef = useRef<ScrollNavigation | null>(null);
    const previewDocumentRef = useRef<Document | null>(null);

    // Latest values for callbacks that outlive a render
    // (iframe load, debounced rendering).
    const projectRef = useRef<EditorProject | null>(null);
    const activePageRef = useRef<EditorPage | null>(null);
    const editsRef = useRef<ProjectEdits>({});
    const sessionFileRef = useRef<HTMLInputElement>(null);
    const storageWarnedRef = useRef(false);

    // False until the stored session was read, so that an empty state
    // does not overwrite it.
    const sessionReadyRef = useRef(false);
    const selectedBlockIdRef = useRef<string | null>(null);
    const renderTimersRef = useRef(new Map<string, number>());

    projectRef.current = project;
    activePageRef.current = activePage;
    selectedBlockIdRef.current = selectedBlockId;

    const selectedBlock = activePage?.blocks.find(
        (block) => block.id === selectedBlockId,
    ) ?? null;

    const selectedDefinition = selectedBlock
        ? project?.blocks.find(
            (block) => block.name === selectedBlock.name,
        ) ?? null
        : null;

    const pageEdits = activePage ? edits[activePage.path] ?? {} : {};

    // Blocks in document order, so a container comes before the Blocks
    // inside it. Blocks the preview does not show go last.
    const listedBlocks = (() => {
        if (!activePage || !layout) {
            return activePage?.blocks ?? [];
        }

        const position = new Map(
            layout.order.map((id, index) => [id, index]),
        );

        return [...activePage.blocks].sort(
            (a, b) => (position.get(a.id) ?? Infinity)
                - (position.get(b.id) ?? Infinity),
        );
    })();

    const selectedAttributes = selectedBlock
        ? pageEdits[selectedBlock.id] ?? selectedBlock.attributes
        : {};

    // Load Editor project data.
    useEffect(() => {
        let cancelled = false;

        async function loadProject() {
            try {
                const response = await fetch('./project.json');

                if (!response.ok) {
                    throw new Error(
                        `Failed to load project.json (${response.status})`,
                    );
                }

                const data = await response.json() as EditorProject;

                if (cancelled) {
                    return;
                }

                // Restore the session of the last visit.
                try {
                    const stored = window.localStorage.getItem(
                        SESSION_STORAGE_KEY,
                    );

                    const restored = stored
                        ? restoreSession(data, JSON.parse(stored))
                        : null;

                    if (restored && restored.applied > 0) {
                        // The ref first: the preview replays from it.
                        editsRef.current = restored.edits;
                        setEdits(restored.edits);

                        setStatus({
                            kind: 'info',
                            text: `Restored ${restored.applied} edited `
                                + `Block${restored.applied === 1 ? '' : 's'} `
                                + 'from your last session.',
                        });
                    }
                } catch {
                    // Storage unavailable or damaged: start empty.
                }

                sessionReadyRef.current = true;

                setProject(data);
                setActivePage(data.pages[0] ?? null);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Failed to load Editor project.',
                    );
                }
            }
        }

        loadProject();

        return () => {
            cancelled = true;
        };
    }, []);

    // Keep the session in the browser, so a reload does not lose edits.
    useEffect(() => {
        if (!project || !sessionReadyRef.current) {
            return;
        }

        const timer = window.setTimeout(() => {
            try {
                if (countEdits(edits) === 0) {
                    window.localStorage.removeItem(SESSION_STORAGE_KEY);
                } else {
                    window.localStorage.setItem(
                        SESSION_STORAGE_KEY,
                        JSON.stringify(createSession(project, edits)),
                    );
                }
            } catch {
                // Usually the storage quota (embedded images are large).
                if (!storageWarnedRef.current) {
                    storageWarnedRef.current = true;

                    setStatus({
                        kind: 'error',
                        text: 'Edits could not be kept in the browser '
                            + '(storage full). Use Session > Save to file.',
                    });
                }
            }
        }, AUTOSAVE_DELAY);

        return () => window.clearTimeout(timer);
    }, [edits, project]);

    // Keep the selected Block visible in the sidebar list.
    useEffect(() => {
        document
            .querySelector('.ed-block-item.is-active')
            ?.scrollIntoView({ block: 'nearest' });
    }, [selectedBlockId]);

    // Highlight the selected Block in the preview.
    function highlightBlock(blockId: string | null) {
        const doc = iframeRef.current?.contentDocument;

        if (!doc) {
            return;
        }

        const elements = doc.querySelectorAll<HTMLElement>(
            '[data-block-id]',
        );

        for (const element of elements) {
            element.style.outline = '';
            element.style.outlineOffset = '';
        }

        if (!blockId) {
            return;
        }

        const target = Array.from(elements).find(
            (element) => element.dataset.blockId === blockId,
        );

        if (!target) {
            return;
        }

        target.style.outline = '2px solid #6366f1';
        target.style.outlineOffset = '2px';
    }

    // Build the context used to render Blocks of the active page.
    function createEditContext(
        runtime: NonNullable<ReturnType<typeof getRuntime>>,
    ): BlockEditContext | null {
        const currentProject = projectRef.current;
        const page = activePageRef.current;

        if (!currentProject || !page) {
            return null;
        }

        return {
            page,
            blocks: currentProject.blocks,
            edits: editsRef.current[page.path] ?? {},
            getTemplate: (slug) => runtime.getTemplate(slug),
        };
    }

    // Re-render ONE Block inside the preview.
    //
    // Only this Block's DOM is replaced; the iframe is not reloaded, so
    // scroll position and the other Blocks' running animations stay.
    // Block scripts are handled explicitly:
    //   1. render the new markup (nothing is touched if this fails),
    //   2. run the cleanup of the old Block, its nested Blocks and its
    //      parent component,
    //   3. swap the DOM,
    //   4. mount the new markup (siblings stay mounted).
    function renderBlockNow(blockId: string): boolean {
        const win = iframeRef.current?.contentWindow;
        const doc = iframeRef.current?.contentDocument;
        const runtime = getRuntime(win);

        if (!win || !doc) {
            return false;
        }

        if (!runtime) {
            setStatus({
                kind: 'error',
                text: 'Live preview needs a rebuilt site '
                    + '(run the normal build, then export again).',
            });

            return false;
        }

        const context = createEditContext(runtime);

        if (!context) {
            return false;
        }

        const old = findBlockElement(doc, blockId);

        if (!old) {
            return false;
        }

        const parent = old.parentElement?.closest<HTMLElement>(
            '[data-component]',
        ) ?? null;

        let unmounted = false;

        try {
            const result = rerenderBlock(doc, context, blockId, {
                beforeReplace: (element) => {
                    unmounted = true;
                    unmountBlockTree(runtime, element, parent);
                },
            });

            if (!result) {
                return false;
            }

            mountBlockTree(
                runtime,
                parent ?? result.root.parentElement ?? doc,
            );

            // A successful render clears an error, not a message.
            setStatus((current) => current?.kind === 'error' ? null : current);
        } catch (err) {
            // Never leave the page without its scripts.
            if (unmounted) {
                mountBlockTree(runtime, parent ?? doc.body);
            }

            setStatus({
                kind: 'error',
                text: err instanceof Error
                    ? err.message
                    : 'Failed to render the Block.',
            });

            return false;
        }

        setLayout(readBlockLayout(doc));

        // The layout may have changed: refresh the navigation cache
        // (without changing the selection) and restore the outline.
        win.requestAnimationFrame(() => {
            navigationRef.current?.refresh(true, true);
            highlightBlock(selectedBlockIdRef.current);
        });

        return true;
    }

    function scheduleBlockRender(blockId: string) {
        const timers = renderTimersRef.current;
        const previous = timers.get(blockId);

        if (previous !== undefined) {
            window.clearTimeout(previous);
        }

        timers.set(
            blockId,
            window.setTimeout(() => {
                timers.delete(blockId);
                renderBlockNow(blockId);
            }, RENDER_DELAY),
        );
    }

    // Apply the saved edits of the page to a freshly loaded preview.
    async function replayEdits(win: Window, pagePath: string) {
        const ids = Object.keys(editsRef.current[pagePath] ?? {});

        if (ids.length === 0) {
            return;
        }

        const runtime = await waitForRuntime(win);

        // The page was switched or reloaded while waiting.
        if (
            iframeRef.current?.contentWindow !== win
            || activePageRef.current?.path !== pagePath
        ) {
            return;
        }

        if (!runtime) {
            setStatus({
                kind: 'error',
                text: 'Live preview needs a rebuilt site '
                    + '(run the normal build, then export again).',
            });

            return;
        }

        const doc = win.document;

        const ordered = Array.from(
            doc.querySelectorAll<HTMLElement>('[data-block-id]'),
        )
            .map((element) => element.dataset.blockId ?? '')
            .filter((id) => ids.includes(id));

        for (const id of ordered) {
            renderBlockNow(id);
        }
    }

    // Select a Block when it is clicked inside the iframe.
    function handlePreviewClick(event: MouseEvent) {
        const element = event.target as Element | null;

        const blockElement = element?.closest<HTMLElement>(
            '[data-block-id]',
        );

        const blockId = blockElement?.dataset.blockId;

        if (!blockId) {
            return;
        }

        const block = activePage?.blocks.find(
            (item) => item.id === blockId,
        );

        if (!block) {
            return;
        }

        setSelectedBlockId(blockId);

        // The next scroll must not re-select anything on its own.
        navigationRef.current?.setActive(blockId);
    }

    // Re-apply highlighting when the selection changes.
    useEffect(() => {
        highlightBlock(selectedBlockId);
    }, [selectedBlockId, activePage]);

    // Initialize navigation and click handling after the preview loads.
    function handlePreviewLoad() {
        const iframe = iframeRef.current;
        const win = iframe?.contentWindow;
        const doc = iframe?.contentDocument;

        if (!win || !doc) {
            return;
        }

        // Dispose the previous page's navigation.
        navigationRef.current?.destroy();
        navigationRef.current = null;

        // Remove the previous document's click listener.
        previewDocumentRef.current?.removeEventListener(
            'click',
            handlePreviewClick,
        );

        // Register click handling on the current preview document.
        previewDocumentRef.current = doc;
        doc.addEventListener('click', handlePreviewClick);

        // Create navigation for the current preview page.
        navigationRef.current = createScrollNavigation(win, {
            getTargetIds: () => {
                return Array.from(
                    doc.querySelectorAll<HTMLElement>(
                        '[data-block-id]',
                    ),
                )
                    .map((element) => element.dataset.blockId ?? '')
                    .filter(Boolean);
            },

            getTargetElement: (id) => {
                return Array.from(
                    doc.querySelectorAll<HTMLElement>(
                        '[data-block-id]',
                    ),
                ).find(
                    (element) => element.dataset.blockId === id,
                ) ?? null;
            },

            // Sync manual iframe scrolling with the sidebar selection.
            onActiveChange: (id) => {
                setSelectedBlockId(id);
            },

            threshold: 0.3,
        });

        setLayout(readBlockLayout(doc));

        // Restore the selected Block after the iframe has loaded.
        highlightBlock(selectedBlockId);

        // Re-apply this page's edits (switching pages reloads the iframe).
        void replayEdits(win, activePageRef.current?.path ?? '');
    }

    // Clean up iframe resources when the Editor is unmounted.
    useEffect(() => {
        return () => {
            for (const timer of renderTimersRef.current.values()) {
                window.clearTimeout(timer);
            }

            renderTimersRef.current.clear();

            navigationRef.current?.destroy();
            navigationRef.current = null;

            previewDocumentRef.current?.removeEventListener(
                'click',
                handlePreviewClick,
            );

            previewDocumentRef.current = null;
        };
    }, []);

    function selectPage(page: EditorPage) {
        // Pending renders belong to the page that is being left.
        for (const timer of renderTimersRef.current.values()) {
            window.clearTimeout(timer);
        }

        renderTimersRef.current.clear();

        // Dispose the previous page's navigation and click listener.
        navigationRef.current?.destroy();
        navigationRef.current = null;

        previewDocumentRef.current?.removeEventListener(
            'click',
            handlePreviewClick,
        );

        previewDocumentRef.current = null;

        setLayout(null);
        setActivePage(page);
        setSelectedBlockId(null);
    }

    function selectBlock(block: EditorBlockInstance) {
        setSelectedBlockId(block.id);

        // Scroll the preview to the selected Block.
        navigationRef.current?.scrollTo(block.id);
    }

    function updateSelectedAttributes(attributes: AttributeValues) {
        if (!selectedBlock) {
            return;
        }

        if (!activePage) {
            return;
        }

        const pagePath = activePage.path;
        const blockId = selectedBlock.id;

        // An edit that restores the exported values is no edit.
        const nextPageEdits = { ...editsRef.current[pagePath] };

        if (isUnchanged(selectedBlock, attributes)) {
            delete nextPageEdits[blockId];
        } else {
            nextPageEdits[blockId] = attributes;
        }

        // Update the ref synchronously: the debounced render reads it.
        const next = { ...editsRef.current, [pagePath]: nextPageEdits };

        if (Object.keys(nextPageEdits).length === 0) {
            delete next[pagePath];
        }

        editsRef.current = next;
        setEdits(next);

        scheduleBlockRender(blockId);
    }

    // Put the selected Block back to its exported values.
    function resetSelectedBlock() {
        if (!selectedBlock || !activePage) {
            return;
        }

        const pagePath = activePage.path;
        const blockId = selectedBlock.id;
        const nextPageEdits = { ...editsRef.current[pagePath] };

        delete nextPageEdits[blockId];

        const next = { ...editsRef.current, [pagePath]: nextPageEdits };

        if (Object.keys(nextPageEdits).length === 0) {
            delete next[pagePath];
        }

        editsRef.current = next;
        setEdits(next);

        scheduleBlockRender(blockId);
    }

    // Show the edits of the current state in the preview from scratch.
    function reloadPreview() {
        iframeRef.current?.contentWindow?.location.reload();
    }

    // Download the session as a file.
    async function saveSessionFile() {
        const currentProject = projectRef.current;

        if (!currentProject) {
            return;
        }

        if (countEdits(editsRef.current) === 0) {
            setStatus({ kind: 'info', text: 'There are no edits to save.' });

            return;
        }

        try {
            const target = await pickSaveTarget(
                'html-editor-session.json',
                {
                    description: 'Editor session',
                    mime: 'application/json',
                    extension: '.json',
                },
            );

            if (!target) {
                return;
            }

            await target.write(
                JSON.stringify(
                    createSession(currentProject, editsRef.current),
                    null,
                    2,
                ),
            );

            setStatus({ kind: 'ok', text: 'Session saved.' });
        } catch (err) {
            setStatus({
                kind: 'error',
                text: err instanceof Error
                    ? err.message
                    : 'Failed to save the session.',
            });
        }
    }

    // Load a session file; it replaces the current edits.
    async function openSessionFile(file: File) {
        const currentProject = projectRef.current;

        if (!currentProject) {
            return;
        }

        try {
            const restored = restoreSession(
                currentProject,
                JSON.parse(await file.text()),
            );

            if (!restored) {
                throw new Error('This is not a HTML Editor session file.');
            }

            if (restored.applied === 0) {
                throw new Error(
                    'None of the edits in this file match the current site.',
                );
            }

            if (
                countEdits(editsRef.current) > 0
                && !window.confirm(
                    'Replace the current edits with the ones in this file?',
                )
            ) {
                return;
            }

            editsRef.current = restored.edits;
            setEdits(restored.edits);
            reloadPreview();

            setStatus({
                kind: restored.skipped > 0 ? 'info' : 'ok',
                text: `Loaded ${restored.applied} edited Block`
                    + `${restored.applied === 1 ? '' : 's'}`
                    + (restored.skipped > 0
                        ? `; ${restored.skipped} no longer in the site.`
                        : '.'),
            });
        } catch (err) {
            setStatus({
                kind: 'error',
                text: err instanceof Error
                    ? err.message
                    : 'Failed to read the session file.',
            });
        }
    }

    // Throw away every edit.
    function discardAllEdits() {
        if (
            countEdits(editsRef.current) === 0
            || !window.confirm('Discard all edits? This cannot be undone.')
        ) {
            return;
        }

        editsRef.current = {};
        setEdits({});
        reloadPreview();
        setStatus({ kind: 'info', text: 'All edits were discarded.' });
    }

    // Let uploads be written to dist/assets/uploads/ instead of embedded.
    async function connectFolder() {
        try {
            const name = await connectAssetsFolder();

            if (name) {
                setFolderVersion((version) => version + 1);
                setStatus({
                    kind: 'ok',
                    text: `Uploads are saved to ${name}/assets/uploads/.`,
                });
            }
        } catch (err) {
            setStatus({
                kind: 'error',
                text: err instanceof Error
                    ? err.message
                    : 'Failed to open the folder.',
            });
        }
    }

    // Save the active page, with all edits applied, as a new HTML file.
    async function saveAs() {
        const page = activePageRef.current;
        const currentProject = projectRef.current;
        const win = iframeRef.current?.contentWindow;

        if (!page || !currentProject) {
            return;
        }

        const runtime = getRuntime(win);

        if (!runtime) {
            setStatus({
                kind: 'error',
                text: 'Saving needs a rebuilt site '
                    + '(run the normal build, then export again).',
            });

            return;
        }

        const baseName = page.path
            .split('/')
            .pop()!
            .replace(/\.html?$/i, '');

        setSaving(true);

        try {
            // The dialog has to open straight from the click.
            const target = await pickSaveTarget(`${baseName}-edited.html`);

            if (!target) {
                return;
            }

            const html = await buildEditedPageHtml(
                new URL(`../${page.path}`, window.location.href).href,
                {
                    page,
                    blocks: currentProject.blocks,
                    edits: editsRef.current[page.path] ?? {},
                    getTemplate: (slug) => runtime.getTemplate(slug),
                },
            );

            await target.write(html);

            setStatus({
                kind: 'ok',
                text: 'Saved. Keep the file next to the assets/ folder.',
            });
        } catch (err) {
            setStatus({
                kind: 'error',
                text: err instanceof Error
                    ? err.message
                    : 'Failed to save the page.',
            });
        } finally {
            setSaving(false);
        }
    }

    if (error) {
        return (
            <div class="ed-state ed-error">
                <h2>Unable to load project</h2>
                <p>{error}</p>
            </div>
        );
    }

    if (!project || !activePage) {
        return (
            <div class="ed-state">
                Loading HTML Editor...
            </div>
        );
    }

    return (
        <div class="ed-workspace">
            <aside class="ed-sidebar">
                <header class="ed-header">
                    <strong>Makelier</strong>
                    <span>HTML Editor</span>
                </header>

                <div class="ed-page-switcher">
                    <select
                        class="ed-page-select"
                        value={activePage.path}
                        onChange={(event) => {
                            const page = project.pages.find(
                                (item) => item.path === event.currentTarget.value,
                            );

                            if (page) {
                                selectPage(page);
                            }
                        }}
                    >
                        {project.pages.map((page) => (
                            <option key={page.path} value={page.path}>
                                {page.path}
                            </option>
                        ))}
                    </select>
                </div>

                <section class="ed-section ed-block-section">
                    <h2>
                        Blocks
                        <span>{activePage.blocks.length}</span>
                    </h2>

                    <div class="ed-list">
                        {listedBlocks.map((block) => {
                            const definition = project.blocks.find(
                                (item) => item.name === block.name,
                            );

                            const depth = layout?.depth[block.id] ?? 0;

                            return (
                                <button
                                    key={block.id}
                                    type="button"
                                    class={`ed-block-item ${selectedBlockId === block.id
                                        ? 'is-active'
                                        : ''
                                        } ${pageEdits[block.id] ? 'is-edited' : ''
                                        } ${depth > 0 ? 'is-nested' : ''}`}
                                    style={{ '--depth': depth } as never}
                                    onClick={() => selectBlock(block)}
                                >
                                    <span class="ed-block-name">
                                        {definition?.title ?? block.name}
                                    </span>

                                    <span class="ed-block-id">
                                        {block.id}
                                    </span>
                                </button>
                            );
                        })}

                        {activePage.blocks.length === 0 && (
                            <p class="ed-empty">
                                No Blocks on this page.
                            </p>
                        )}
                    </div>
                </section>
            </aside>

            <main class="ed-preview">
                <div class="ed-preview-toolbar">
                    <span>{activePage.path}</span>

                    {status && (
                        <span class={`ed-status is-${status.kind}`}>
                            {status.text}
                        </span>
                    )}

                    <details class="ed-menu">
                        <summary class="ed-button is-secondary">
                            Session
                            {countEdits(edits) > 0 && (
                                <span class="ed-badge">
                                    {countEdits(edits)}
                                </span>
                            )}
                        </summary>

                        <div class="ed-menu-list">
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.currentTarget
                                        .closest('details')
                                        ?.removeAttribute('open');
                                    void saveSessionFile();
                                }}
                            >
                                Save to file…
                            </button>

                            <button
                                type="button"
                                onClick={(event) => {
                                    event.currentTarget
                                        .closest('details')
                                        ?.removeAttribute('open');
                                    sessionFileRef.current?.click();
                                }}
                            >
                                Open file…
                            </button>

                            <button
                                type="button"
                                class="is-danger"
                                onClick={(event) => {
                                    event.currentTarget
                                        .closest('details')
                                        ?.removeAttribute('open');
                                    discardAllEdits();
                                }}
                            >
                                Discard all edits
                            </button>
                        </div>
                    </details>

                    <input
                        ref={sessionFileRef}
                        type="file"
                        accept="application/json,.json"
                        hidden
                        onChange={(event) => {
                            const input = event.currentTarget;
                            const file = input.files?.[0];

                            input.value = '';

                            if (file) {
                                void openSessionFile(file);
                            }
                        }}
                    />

                    {isFolderAccessSupported() && (
                        <button
                            type="button"
                            class="ed-button is-secondary"
                            title="Choose the site's dist folder so uploads are saved as files"
                            onClick={() => void connectFolder()}
                        >
                            {getConnectedFolderName()
                                ? `Assets: ${getConnectedFolderName()}`
                                : 'Assets folder…'}
                        </button>
                    )}

                    <button
                        type="button"
                        class="ed-button"
                        disabled={saving}
                        onClick={() => void saveAs()}
                    >
                        Save as…
                    </button>
                </div>

                <iframe
                    key={activePage.path}
                    ref={iframeRef}
                    class="ed-preview-frame"
                    src={`../${activePage.path}`}
                    title="Website preview"
                    onLoad={handlePreviewLoad}
                />
            </main>

            <AttributeInspector
                definition={selectedDefinition}
                block={selectedBlock}
                attributes={selectedAttributes}
                edited={Boolean(selectedBlock && pageEdits[selectedBlock.id])}
                onChange={updateSelectedAttributes}
                onReset={resetSelectedBlock}
            />
        </div>
    );
}

export default App;
