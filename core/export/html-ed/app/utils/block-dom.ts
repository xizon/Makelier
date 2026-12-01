import type {
    EditorBlockDefinition,
    EditorPage,
} from '../../project-loader.ts';

import type {
    AttributeValues,
} from '../../../../utils/types.ts';

import {
    renderBlockHtml,
    type TemplateFunction,
} from './block-renderer.ts';

/**
 * Block DOM
 *
 * Replaces Block elements inside a Document with freshly rendered markup.
 * Pure DOM work (no mounting), so it is shared by:
 * - the live preview (iframe document + mount lifecycle), and
 * - "Save as" (a parsed copy of the original HTML).
 *
 * Blocks can be nested (Scenes > SceneItem > Parallax ...). A re-rendered
 * Block brings its nested Blocks back in their ORIGINAL state, so the IDs
 * are re-assigned to the new nested elements and every nested Block that
 * has edits is rendered again.
 */

export const BLOCK_ID_ATTRIBUTE = 'data-mkl-block-id';

export interface BlockEditContext {
    page: EditorPage;
    blocks: EditorBlockDefinition[];

    /** Edited attributes of this page, by Block ID. */
    edits: Record<string, AttributeValues>;

    /** Resolve a Template by component slug (manifest name). */
    getTemplate: (slug: string) => TemplateFunction | undefined;
}

export interface RerenderHooks {
    /**
     * Called once for the top Block, after its new markup was rendered
     * successfully and right before the old element is removed.
     * The live preview unmounts controllers here.
     */
    beforeReplace?: (old: HTMLElement) => void;
}

export interface RerenderResult {
    /** The element that was removed. */
    old: HTMLElement;

    /** The first element of the new markup. */
    root: HTMLElement;

    /** IDs of every Block that was rendered (top Block + edited nested). */
    touched: string[];
}

export function findBlockElement(
    root: ParentNode,
    blockId: string,
): HTMLElement | null {
    for (const element of root.querySelectorAll<HTMLElement>(
        `[${BLOCK_ID_ATTRIBUTE}]`,
    )) {
        if (element.getAttribute(BLOCK_ID_ATTRIBUTE) === blockId) {
            return element;
        }
    }

    return null;
}

interface ReplaceResult {
    old: HTMLElement;
    root: HTMLElement;
    nestedIds: string[];
}

function replaceOne(
    doc: Document,
    context: BlockEditContext,
    blockId: string,
    beforeReplace?: (old: HTMLElement) => void,
): ReplaceResult | null {
    const old = findBlockElement(doc, blockId);

    if (!old) {
        return null;
    }

    const instance = context.page.blocks.find(
        (block) => block.id === blockId,
    );

    const definition = instance
        ? context.blocks.find((block) => block.name === instance.name)
        : undefined;

    if (!instance || !definition) {
        return null;
    }

    // The Runtime registers Templates by manifest name.
    const slug = definition.manifest.name || definition.name;
    const Template = context.getTemplate(slug);

    if (!Template) {
        throw new Error(
            `Template "${slug}" is not registered in the preview page.`,
        );
    }

    const html = renderBlockHtml({
        Template,
        attributes: context.edits[blockId] ?? instance.attributes,
        slots: instance.slots,
        config: definition.config,
    });

    const holder = doc.createElement('template');

    holder.innerHTML = html.trim();

    const root = holder.content.firstElementChild as HTMLElement | null;

    if (!root) {
        throw new Error(`Block "${blockId}" rendered no element.`);
    }

    // Nested Blocks of the old element, in document order.
    const nested = Array.from(
        old.querySelectorAll<HTMLElement>(`[${BLOCK_ID_ATTRIBUTE}]`),
    ).map((element) => ({
        id: element.getAttribute(BLOCK_ID_ATTRIBUTE) ?? '',
        component: element.getAttribute('data-component') ?? '',
    }));

    root.setAttribute(BLOCK_ID_ATTRIBUTE, blockId);

    // Give the new nested elements the old IDs, matched by component
    // and order.
    const used = new Set<Element>();

    for (const item of nested) {
        if (!item.id || !item.component) {
            continue;
        }

        const target = Array.from(
            holder.content.querySelectorAll<HTMLElement>(
                '[data-component]',
            ),
        ).find(
            (element) =>
                !used.has(element)
                && element !== root
                && element.getAttribute('data-component')
                === item.component,
        );

        if (target) {
            target.setAttribute(BLOCK_ID_ATTRIBUTE, item.id);
            used.add(target);
        }
    }

    beforeReplace?.(old);

    old.replaceWith(holder.content);

    return {
        old,
        root,
        nestedIds: nested.map((item) => item.id).filter(Boolean),
    };
}

/**
 * Re-render a Block (and its edited nested Blocks) in the document.
 *
 * Returns null when the Block is not in the document.
 * Throws when a Template is missing or rendering fails; the DOM is only
 * modified after a successful render.
 */
export function rerenderBlock(
    doc: Document,
    context: BlockEditContext,
    blockId: string,
    hooks: RerenderHooks = {},
): RerenderResult | null {
    const first = replaceOne(
        doc,
        context,
        blockId,
        hooks.beforeReplace,
    );

    if (!first) {
        return null;
    }

    const touched = new Set<string>([blockId]);

    function visit(nestedIds: string[]): void {
        for (const id of nestedIds) {
            if (touched.has(id) || !context.edits[id]) {
                continue;
            }

            const result = replaceOne(doc, context, id);

            if (!result) {
                continue;
            }

            touched.add(id);
            visit(result.nestedIds);
        }
    }

    visit(first.nestedIds);

    return {
        old: first.old,
        root: first.root,
        touched: [...touched],
    };
}
