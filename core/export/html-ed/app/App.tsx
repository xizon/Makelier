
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
    createScrollNavigation,
    type ScrollNavigation,
} from './utils/block-navigation.ts';

function App() {
    const [project, setProject] = useState<EditorProject | null>(null);
    const [activePage, setActivePage] = useState<EditorPage | null>(null);
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
    const [editedAttributes, setEditedAttributes] = useState<
        Record<string, AttributeValues>
    >({});
    const [error, setError] = useState('');

    const iframeRef = useRef<HTMLIFrameElement>(null);
    const navigationRef = useRef<ScrollNavigation | null>(null);
    const previewDocumentRef = useRef<Document | null>(null);

    const selectedBlock = activePage?.blocks.find(
        (block) => block.id === selectedBlockId,
    ) ?? null;

    const selectedDefinition = selectedBlock
        ? project?.blocks.find(
            (block) => block.name === selectedBlock.name,
        ) ?? null
        : null;

    const selectedAttributes = selectedBlock
        ? editedAttributes[selectedBlock.id] ?? selectedBlock.attributes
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
            '[data-mkl-block-id]',
        );

        for (const element of elements) {
            element.style.outline = '';
            element.style.outlineOffset = '';
        }

        if (!blockId) {
            return;
        }

        const target = Array.from(elements).find(
            (element) => element.dataset.mklBlockId === blockId,
        );

        if (!target) {
            return;
        }

        target.style.outline = '2px solid #6366f1';
        target.style.outlineOffset = '2px';
    }

    // Select a Block when it is clicked inside the iframe.
    function handlePreviewClick(event: MouseEvent) {
        const element = event.target as Element | null;

        const blockElement = element?.closest<HTMLElement>(
            '[data-mkl-block-id]',
        );

        const blockId = blockElement?.dataset.mklBlockId;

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
                        '[data-mkl-block-id]',
                    ),
                )
                    .map((element) => element.dataset.mklBlockId ?? '')
                    .filter(Boolean);
            },

            getTargetElement: (id) => {
                return Array.from(
                    doc.querySelectorAll<HTMLElement>(
                        '[data-mkl-block-id]',
                    ),
                ).find(
                    (element) => element.dataset.mklBlockId === id,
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
    }

    // Clean up iframe resources when the Editor is unmounted.
    useEffect(() => {
        return () => {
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

        setEditedAttributes((current) => ({
            ...current,
            [selectedBlock.id]: attributes,
        }));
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
                                        }`}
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
                    <span>Preview</span>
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
