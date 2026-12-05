import {
    BLOCK_ID_ATTRIBUTE,
    rerenderBlock,
} from '../../../../core/block-editor/browser/block-dom.ts';


import type {
    BlockEditContext,
} from '../../../../core/utils/types.ts';
/**
 * Save As
 *
 * Builds a new HTML file from the page's ORIGINAL exported HTML plus the
 * edits. The live preview is not serialized, because it contains runtime
 * state (inline styles from animations, canvases, generated dots, the
 * selection outline) that the page's own scripts recreate on load.
 */

export async function buildEditedPageHtml(
    pageUrl: string,
    context: BlockEditContext,
): Promise<string> {
    const response = await fetch(pageUrl, { cache: 'no-store' });

    if (!response.ok) {
        throw new Error(
            `Failed to read ${pageUrl} (${response.status})`,
        );
    }

    const source = await response.text();

    const doc = new DOMParser().parseFromString(
        source,
        'text/html',
    );

    // Edited Blocks in document order (outer before nested).
    const ordered = Array.from(
        doc.querySelectorAll<HTMLElement>(`[${BLOCK_ID_ATTRIBUTE}]`),
    )
        .map((element) => element.getAttribute(BLOCK_ID_ATTRIBUTE) ?? '')
        .filter((id) => id && context.edits[id]);

    const done = new Set<string>();

    for (const id of ordered) {
        if (done.has(id)) {
            continue;
        }

        const result = rerenderBlock(doc, context, id);

        result?.touched.forEach((touched) => done.add(touched));
    }

    // Editor markers are not part of the site.
    doc.querySelectorAll(`[${BLOCK_ID_ATTRIBUTE}]`).forEach(
        (element) => element.removeAttribute(BLOCK_ID_ATTRIBUTE),
    );

    // Keep everything before <html> (doctype and the generated comment).
    const prefix =
        source.match(/^[\s\S]*?(?=<html[\s>])/i)?.[0]
        ?? '<!DOCTYPE html>\n';

    return `${prefix}${doc.documentElement.outerHTML}\n`;
}
