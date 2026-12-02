import type {
    EditorBlockInstance,
    EditorProject,
} from '../../project-loader.ts';

import type {
    AttributeValues,
} from '../../../../utils/types.ts';

/**
 * Editor Session
 *
 * The edits of an editing session, in a form that can be stored (browser
 * storage) or exchanged (a JSON file).
 *
 * Only the DIFFERENCE from the exported project is stored. Attributes that
 * were not changed keep following the project, so a session still applies
 * after the site was rebuilt with new content. Blocks and pages that no
 * longer exist are skipped when a session is restored.
 */

export const SESSION_KIND = 'makelier-html-ed-session';
export const SESSION_VERSION = 1;

/** Page path -> Block ID -> edited attributes (complete sets). */
export type PageEdits = Record<string, AttributeValues>;
export type ProjectEdits = Record<string, PageEdits>;

export interface SessionBlockEdit {
    /** Block name, to detect an ID that now belongs to another Block. */
    name: string;

    /** Attributes that differ from the exported project. */
    set: AttributeValues;
}

export interface EditorSession {
    kind: typeof SESSION_KIND;
    version: number;
    savedAt: string;
    pages: Record<string, Record<string, SessionBlockEdit>>;
}

export interface RestoreResult {
    edits: ProjectEdits;

    /** Number of Blocks restored. */
    applied: number;

    /** Number of Blocks that could not be restored. */
    skipped: number;
}

export function isEqualValue(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }

    if (
        typeof a !== 'object'
        || typeof b !== 'object'
        || a === null
        || b === null
    ) {
        return false;
    }

    if (Array.isArray(a) !== Array.isArray(b)) {
        return false;
    }

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) {
        return false;
    }

    return keysA.every(
        (key) => Object.hasOwn(b, key)
            && isEqualValue(
                (a as Record<string, unknown>)[key],
                (b as Record<string, unknown>)[key],
            ),
    );
}

/**
 * The attributes of `attributes` that differ from `baseline`.
 */
export function diffAttributes(
    baseline: AttributeValues,
    attributes: AttributeValues,
): AttributeValues {
    const changed: AttributeValues = {};

    for (const [name, value] of Object.entries(attributes)) {
        if (!isEqualValue(baseline[name], value)) {
            changed[name] = value;
        }
    }

    return changed;
}

/**
 * True when the attributes are the same as the exported ones.
 */
export function isUnchanged(
    instance: EditorBlockInstance,
    attributes: AttributeValues,
): boolean {
    return Object.keys(diffAttributes(instance.attributes, attributes))
        .length === 0;
}

export function countEdits(edits: ProjectEdits): number {
    return Object.values(edits).reduce(
        (total, page) => total + Object.keys(page).length,
        0,
    );
}

export function createSession(
    project: EditorProject,
    edits: ProjectEdits,
): EditorSession {
    const pages: EditorSession['pages'] = {};

    for (const page of project.pages) {
        for (const [id, attributes] of Object.entries(
            edits[page.path] ?? {},
        )) {
            const instance = page.blocks.find((block) => block.id === id);

            if (!instance) {
                continue;
            }

            const set = diffAttributes(instance.attributes, attributes);

            if (Object.keys(set).length === 0) {
                continue;
            }

            pages[page.path] ??= {};
            pages[page.path][id] = { name: instance.name, set };
        }
    }

    return {
        kind: SESSION_KIND,
        version: SESSION_VERSION,
        savedAt: new Date().toISOString(),
        pages,
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object'
        && value !== null
        && !Array.isArray(value);
}

/**
 * Apply a stored session to the project.
 *
 * Returns null when `raw` is not a session of this Editor.
 */
export function restoreSession(
    project: EditorProject,
    raw: unknown,
): RestoreResult | null {
    if (
        !isRecord(raw)
        || raw.kind !== SESSION_KIND
        || typeof raw.version !== 'number'
        || raw.version > SESSION_VERSION
        || !isRecord(raw.pages)
    ) {
        return null;
    }

    const edits: ProjectEdits = {};
    let applied = 0;
    let skipped = 0;

    for (const [path, blocks] of Object.entries(raw.pages)) {
        const page = project.pages.find((item) => item.path === path);

        if (!isRecord(blocks)) {
            continue;
        }

        for (const [id, entry] of Object.entries(blocks)) {
            const instance = page?.blocks.find((block) => block.id === id);

            if (
                !instance
                || !isRecord(entry)
                || entry.name !== instance.name
                || !isRecord(entry.set)
            ) {
                skipped++;
                continue;
            }

            // Ignore attributes the Block no longer has.
            const definition = project.blocks.find(
                (block) => block.name === instance.name,
            );

            const known = definition?.config.attributes ?? {};

            const set = Object.fromEntries(
                Object.entries(entry.set).filter(
                    ([name]) => Object.hasOwn(known, name),
                ),
            );

            if (Object.keys(set).length === 0) {
                skipped++;
                continue;
            }

            edits[path] ??= {};
            edits[path][id] = { ...instance.attributes, ...set };
            applied++;
        }
    }

    return { edits, applied, skipped };
}
