/**
 * Customizer live preview (runs inside the preview iframe).
 *
 * Everything the HTML Editor does to preview an edit is reused as is:
 *
 *   rerenderBlock()      replaces ONE Block's DOM with a fresh render of
 *                        its own Template (html-ed/app/utils/block-dom.ts)
 *   unmount / mount      keeps the Block's controller (animation, slider,
 *                        ...) alive (html-ed/app/utils/runtime-bridge.ts)
 *
 * The Templates come from the page's own bundle, through
 * `window.__MAKELIER_RUNTIME__`, so the preview needs no copy of them.
 *
 * Besides the live DOM, the script keeps a SNAPSHOT of the edited page:
 * the page's original HTML with the edited Blocks re-rendered (exactly
 * what "Save as" does in the HTML Editor). It is sent to the controls pane
 * as an ordinary Customizer setting, so "Publish" stores the attributes
 * and the rendered page together, and the front end can print the page
 * with plain PHP.
 */

import type {
    AttributeValues,
    BlockAttributeConfig,
    BlockEditContext,
    EditorBlockDefinition,
    EditorPage,
} from '../../../core/utils/types.ts';

import {
    BLOCK_ID_ATTRIBUTE,
    findBlockElement,
    rerenderBlock,
} from '../../../core/block-editor/browser/block-dom.ts';

import {
    mountBlockTree,
    unmountBlockTree,
    waitForRuntime,
} from '../../../core/block-editor/browser/runtime-bridge.ts';

interface SettingInfo {
    id: string;

    /** False when the instance had no value (the Template's own default applies). */
    present: boolean;

    /** The default registered for the Customizer setting. */
    default: unknown;
}

interface PreviewData {
    slug: string;

    /** The page body as exported: tokens, `data-block-id` markers. */
    html: string;

    page: EditorPage;
    blocks: EditorBlockDefinition[];
    settings: Record<string, Record<string, SettingInfo>>;

    snapshotSetting: string;
    hash: string;

    themeUri: string;
    pageUrls: Record<string, string>;
}

interface CustomizeApi {
    (id: string): { get: () => unknown; bind: (callback: () => void) => void } | undefined;
    bind: (event: string, callback: () => void) => void;
    preview: {
        send: (event: string, data: unknown) => void;
        bind: (event: string, callback: () => void) => void;
    };
}

declare global {
    interface Window {
        MakelierTheme?: PreviewData;
        wp?: { customize?: CustomizeApi };
    }
}

const SNAPSHOT_DELAY = 500;
const RENDER_DELAY = 60;

/** JSON with sorted keys, to compare values regardless of key order. */
function stable(value: unknown): string {
    return JSON.stringify(value, (_key, item) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
            return Object.fromEntries(
                Object.entries(item as Record<string, unknown>)
                    .sort(([a], [b]) => a.localeCompare(b)),
            );
        }

        return item;
    });
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Give a value coming from a Customizer control the shape the Template
 * expects (number inputs return strings, PHP turns {} into []).
 */
function coerce(value: unknown, config: BlockAttributeConfig | undefined): unknown {
    if (!config) {
        return value;
    }

    const type = Array.isArray(config.type) ? config.type[0] : config.type;

    if (config.enum?.length) {
        return config.enum.find((item) => String(item) === String(value)) ?? value;
    }

    switch (type) {
        case 'number': {
            if (value === '' || value === null || value === undefined) {
                return value;
            }

            const number = Number(value);

            return Number.isFinite(number) ? number : value;
        }

        case 'boolean':
            return value === true || value === 'true' || value === 1 || value === '1';

        case 'array':
            return Array.isArray(value)
                ? value.map((item) => coerce(item, config.items))
                : [];

        case 'object': {
            const source = (
                value && typeof value === 'object' && !Array.isArray(value)
                    ? value
                    : {}
            ) as Record<string, unknown>;

            return Object.fromEntries(
                Object.entries(source).map(([key, item]) => [
                    key,
                    coerce(item, config.properties?.[key]),
                ]),
            );
        }

        default:
            return value;
    }
}

async function start(): Promise<void> {
    const data = window.MakelierTheme;
    const api = window.wp?.customize;

    if (!data || !api) {
        return;
    }

    const runtime = await waitForRuntime(window);

    if (!runtime) {
        console.warn('[Makelier] The page was built without the runtime bridge.');

        return;
    }

    const definitions = new Map(
        data.blocks.map((block) => [block.name, block]),
    );

    const instances = new Map(
        data.page.blocks.map((block) => [block.id, block]),
    );

    // ---- Values ------------------------------------------------------

    function readAttributes(blockId: string): AttributeValues {
        const instance = instances.get(blockId);
        const definition = instance && definitions.get(instance.name);

        if (!instance || !definition) {
            return {};
        }

        const result: AttributeValues = { ...instance.attributes };

        for (const [name, info] of Object.entries(data!.settings[blockId] ?? {})) {
            const setting = api!(info.id);

            if (!setting) {
                continue;
            }

            const config = definition.config.attributes[name];
            const value = coerce(setting.get(), config);

            // Never touched, and the instance had no value either:
            // let the Template use its own default.
            if (!info.present && stable(value) === stable(coerce(info.default, config))) {
                delete result[name];

                continue;
            }

            result[name] = value;
        }

        return result;
    }

    function isEdited(blockId: string): boolean {
        const instance = instances.get(blockId);

        return Boolean(instance)
            && stable(readAttributes(blockId)) !== stable(instance!.attributes);
    }

    function editedIds(): string[] {
        return [...instances.keys()].filter(isEdited);
    }

    function createContext(edits: Record<string, AttributeValues>): BlockEditContext {
        return {
            page: data!.page,
            blocks: data!.blocks,
            edits,
            getTemplate: (slug) => runtime!.getTemplate(slug),
        };
    }

    // ---- Live DOM ----------------------------------------------------

    const liveEdits: Record<string, AttributeValues> = {};

    function renderLive(ids: string[]): void {
        const context = createContext(liveEdits);
        const done = new Set<string>();

        for (const id of ids) {
            liveEdits[id] = readAttributes(id);
        }

        for (const id of ids) {
            if (done.has(id)) {
                continue;
            }

            const old = findBlockElement(document, id);

            if (!old) {
                continue;
            }

            const parent = old.parentElement?.closest<HTMLElement>(
                '[data-component]',
            ) ?? null;

            let unmounted = false;

            try {
                const result = rerenderBlock(document, context, id, {
                    beforeReplace: (element) => {
                        unmounted = true;
                        unmountBlockTree(runtime!, element, parent);
                    },
                });

                if (!result) {
                    continue;
                }

                result.touched.forEach((touched) => done.add(touched));

                mountBlockTree(
                    runtime!,
                    parent ?? result.root.parentElement ?? document,
                );
            } catch (error) {
                console.error('[Makelier] Failed to render Block', id, error);

                // Never leave the page without its scripts.
                if (unmounted) {
                    mountBlockTree(runtime!, parent ?? document.body);
                }
            }
        }
    }

    // ---- Snapshot ----------------------------------------------------

    function tokenize(html: string): string {
        let result = html.split(data!.themeUri).join('{{MKL_THEME_URI}}');

        const pages = Object.entries(data!.pageUrls)
            .sort(([, a], [, b]) => b.length - a.length);

        for (const [slug, url] of pages) {
            result = result.replace(
                new RegExp(`${escapeRegExp(url)}(?=["'#?\\s,)])`, 'g'),
                `{{MKL_PAGE:${slug}}}`,
            );
        }

        return result;
    }

    function buildSnapshot(): string {
        const ids = editedIds();

        if (ids.length === 0) {
            return '';
        }

        const edits = Object.fromEntries(
            ids.map((id) => [id, readAttributes(id)]),
        );

        const context = createContext(edits);

        // Start from the ORIGINAL markup, not from the live DOM: the live
        // DOM holds runtime state the page's scripts recreate on load.
        const doc = new DOMParser().parseFromString(
            `<!DOCTYPE html><html><head></head><body>${data!.html}</body></html>`,
            'text/html',
        );

        const ordered = Array.from(
            doc.querySelectorAll<HTMLElement>(`[${BLOCK_ID_ATTRIBUTE}]`),
        )
            .map((element) => element.getAttribute(BLOCK_ID_ATTRIBUTE) ?? '')
            .filter((id) => edits[id]);

        const done = new Set<string>();

        for (const id of ordered) {
            if (done.has(id)) {
                continue;
            }

            rerenderBlock(doc, context, id)?.touched.forEach(
                (touched) => done.add(touched),
            );
        }

        doc.querySelectorAll(`[${BLOCK_ID_ATTRIBUTE}]`).forEach(
            (element) => element.removeAttribute(BLOCK_ID_ATTRIBUTE),
        );

        return `<!--mkl:v=${data!.hash}-->${tokenize(doc.body.innerHTML)}`;
    }

    let snapshotTimer: number | undefined;

    function scheduleSnapshot(): void {
        window.clearTimeout(snapshotTimer);

        snapshotTimer = window.setTimeout(() => {
            const next = buildSnapshot();
            const current = api!(data!.snapshotSetting)?.get() ?? '';

            if (next !== current) {
                api!.preview.send('makelier-snapshot', {
                    setting: data!.snapshotSetting,
                    value: next,
                });
            }
        }, SNAPSHOT_DELAY);
    }

    // ---- Wiring ------------------------------------------------------

    // Saved or unsaved values that differ from the exported page.
    renderLive(editedIds());
    scheduleSnapshot();

    const pending = new Set<string>();
    let renderTimer: number | undefined;

    function schedule(blockId: string): void {
        pending.add(blockId);

        window.clearTimeout(renderTimer);

        renderTimer = window.setTimeout(() => {
            const ids = [...pending];

            pending.clear();

            // Document order: outer Blocks before nested ones.
            ids.sort((a, b) => {
                const first = findBlockElement(document, a);
                const second = findBlockElement(document, b);

                if (!first || !second || first === second) {
                    return 0;
                }

                return first.compareDocumentPosition(second)
                    & Node.DOCUMENT_POSITION_FOLLOWING
                    ? -1
                    : 1;
            });

            renderLive(ids);
            scheduleSnapshot();
        }, RENDER_DELAY);
    }

    for (const [blockId, attributes] of Object.entries(data.settings)) {
        for (const info of Object.values(attributes)) {
            api(info.id)?.bind(() => schedule(blockId));
        }
    }
}

void start();
