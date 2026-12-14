import fs from 'node:fs';
import path from 'node:path';

import type {
    RouteEntry,
    RouteMatch,
    RouteTable,
    SlotTarget,
} from '../../utils/types.ts';

import { SlotError } from './errors.ts';

const SLUG = '{slug}';

/** Output folders a route may point to, and the kind each one stands for. */
const KINDS: Record<string, RouteMatch['kind']> = {
    templates: 'template',
    parts: 'part',
    sections: 'section',
    snippets: 'snippet',
    layout: 'layout',
};

/**
 * `<folder>/<name>.<ext>`; the name may contain dots (`page.about`) and one
 * sub folder (`customers/login`, a Shopify template).
 */
const TEMPLATE_PATH = /^(templates|parts|sections|snippets|layout)\/([^/]+(?:\/[^/]+)?)\.(?:html|liquid|json)$/;

/** Keys of the map file that are settings, not routes. */
export interface MapSettings {
    /** `"$enabled": false` switches the engine off (every page keeps the old rule). */
    enabled?: boolean;
    autoParts?: boolean;
    slotAttribute?: string;
}

export interface LoadedRoutes {
    table: RouteTable;
    settings: MapSettings;

    /** The map file that was read, if any. */
    file: string | null;
}

/**
 * Match a `pages/` folder name against a route table.
 *
 * 1. Fixed keys win: "single", "404", "default".
 * 2. Then keys that end in "-{slug}", longest prefix first, so
 *    "category-{slug}" beats a shorter "cat-{slug}", and "page-home" is
 *    never taken by "page".
 *
 * Returns null when nothing matches (the page keeps the default rule).
 */
export function matchRoute(name: string, table: RouteTable): RouteMatch | null {
    const fixed = table[name];

    if (fixed && !name.includes(SLUG)) {
        return build(name, '', fixed);
    }

    const patterns = Object.keys(table)
        .filter((key) => key.endsWith(`-${SLUG}`))
        .sort((a, b) => b.length - a.length);

    for (const key of patterns) {
        const prefix = key.slice(0, -SLUG.length);

        if (name.startsWith(prefix) && name.length > prefix.length) {
            return build(key, name.slice(prefix.length), table[key]);
        }
    }

    return null;
}

function build(key: string, slug: string, entry: RouteEntry): RouteMatch {
    const template = entry.template.split(SLUG).join(slug);

    const match = TEMPLATE_PATH.exec(template);

    if (!match) {
        throw new SlotError(
            `Route "${key}": template "${entry.template}" must look like `
            + '"<folder>/<name>.<ext>", folder: templates, parts, sections, '
            + 'snippets or layout; ext: html, liquid or json.',
        );
    }

    if (entry.template.includes(SLUG) && !key.includes(SLUG)) {
        throw new SlotError(
            `Route "${key}": "{slug}" is only available in keys that end in "-{slug}".`,
        );
    }

    return {
        key,
        slug,
        template,
        kind: KINDS[match[1]],
        name: match[2],
        front: entry.front === true,
    };
}

/**
 * The default table of the target, plus the Site's map file.
 *
 * The map file is a flat object, as documented:
 *
 *   { "static-{slug}": { "template": "templates/page-{slug}.html" } }
 *
 * Its keys are merged over the defaults (a key replaces the default one,
 * `null` removes it). Keys that start with "$" are settings.
 */
export function loadRoutes(siteRoot: string, target: SlotTarget): LoadedRoutes {
    const file = path.join(siteRoot, target.mapFile);

    if (!fs.existsSync(file)) {
        return { table: { ...target.routes }, settings: {}, file: null };
    }

    let raw: Record<string, unknown>;

    try {
        raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    } catch (error) {
        throw new SlotError(
            `${target.mapFile} is not valid JSON: ${(error as Error).message}`,
        );
    }

    const table: RouteTable = { ...target.routes };
    const settings: MapSettings = {};

    for (const [key, value] of Object.entries(raw)) {
        if (key === '$schema') {
            continue;
        }

        if (key.startsWith('$')) {
            if (key === '$enabled') {
                settings.enabled = value !== false;
            } else if (key === '$autoParts') {
                settings.autoParts = value !== false;
            } else if (key === '$slotAttribute' && typeof value === 'string') {
                settings.slotAttribute = value;
            } else {
                throw new SlotError(`${target.mapFile}: unknown setting "${key}".`);
            }

            continue;
        }

        if (value === null) {
            delete table[key];
            continue;
        }

        const entry = value as Partial<RouteEntry>;

        if (!entry || typeof entry.template !== 'string') {
            throw new SlotError(
                `${target.mapFile}: "${key}" needs a "template" string.`,
            );
        }

        table[key] = { template: entry.template, front: entry.front === true };
    }

    return { table, settings, file };
}
