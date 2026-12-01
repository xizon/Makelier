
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

type PageEdits = Record<string, AttributeValues>;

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
    const [edits, setEdits] = useState<Record<string, PageEdits>>({});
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
    const editsRef = useRef<Record<string, PageEdits>>({});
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

            setStatus(null);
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

        // Update the ref synchronously: the debounced render reads it.
        const next = {
            ...editsRef.current,
            [pagePath]: {
                ...editsRef.current[pagePath],
                [blockId]: attributes,
            },
        };

        editsRef.current = next;
        setEdits(next);

        scheduleBlockRender(blockId);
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
                        {activePage.blocks.map((block) => {
                            const definition = project.blocks.find(
                                (item) => item.name === block.name,
                            );

                            return (
                                <button
                                    key={block.id}
                                    type="button"
                                    class={`ed-block-item ${selectedBlockId === block.id
                                        ? 'is-active'
                                        : ''
                                        } ${pageEdits[block.id] ? 'is-edited' : ''}`}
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
                onChange={updateSelectedAttributes}
            />
        </div>
    );
}

export default App;
