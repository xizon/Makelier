import { parseSlot  } from './parse-slot.ts';

import {
    SlotError,
    printSlotError,
    printSlotWarning,
    suggest,
} from './errors.ts';

import {
    childNodesOf,
    classList,
    contains,
    getAttr,
    isElement,
    isText,
    parseHtmlFragment,
    removeAttr,
    serializeAttributes,
    serializeNode,
    walkElements,
} from './dom.ts';

import type {
    CompileOptions,
    CompileResult,
    HtmlElement,
    HtmlNode,
    SlotContext,
    SlotDefinition,
    SlotTarget,
    ParsedSlot
} from '../../utils/types.ts';

/** Attributes that only exist for the editors; never part of a template. */
const EDITOR_ATTRIBUTES = ['data-block-id'];

interface Loop {
    el: HtmlElement;
    paginations: HtmlElement[];
}

interface State {
    target: SlotTarget;
    options: CompileOptions;
    attribute: string;
    overrides: Map<HtmlElement, () => string>;
    consumed: Set<HtmlElement>;
    used: Set<string>;
    loops: Map<HtmlElement, Loop>;
    paginationOwner: Map<HtmlElement, Loop>;
    wrapped: Set<HtmlElement>;
    linked: Set<HtmlElement>;
    warned: Set<string>;
    reports: Record<string, unknown>;
    hasSlot: WeakMap<HtmlElement, boolean>;
}

// ---- Helpers ---------------------------------------------------------------

function slotValue(el: HtmlElement, st: State): string | undefined {
    return getAttr(el, st.attribute);
}

function describe(el: HtmlElement, st: State): string {
    const value = slotValue(el, st);

    return value !== undefined ? `<${el.tagName} ${st.attribute}="${value}">` : `<${el.tagName}>`;
}

function warn(st: State, message: string): void {
    if (st.warned.has(message)) {
        return;
    }

    st.warned.add(message);

    const text = `${message} (in ${st.options.source})`;

    if (st.options.onWarning) {
        st.options.onWarning(text);
    } else {
        printSlotWarning(text);
    }
}

function containsSlot(el: HtmlElement, st: State): boolean {
    const cached = st.hasSlot.get(el);

    if (cached !== undefined) {
        return cached;
    }

    const result = slotValue(el, st) !== undefined
        || childNodesOf(el).some((child) => isElement(child) && containsSlot(child, st));

    st.hasSlot.set(el, result);

    return result;
}

/** Slot elements in document order. */
function collectSlots(roots: HtmlNode[], st: State): HtmlElement[] {
    const found: HtmlElement[] = [];

    walkElements(roots, (el) => {
        if (slotValue(el, st) !== undefined) {
            found.push(el);
        }
    });

    return found;
}

// ---- Validation ------------------------------------------------------------

function validateSlot(
    el: HtmlElement,
    parsed: ParsedSlot,
    st: State,
    errors: string[],
): void {
    const { slots } = st.target;
    const definition = slots[parsed.name];

    if (!definition) {
        const hint = suggest(parsed.name, Object.keys(slots));

        errors.push(
            `Unknown slot "${parsed.name}" on ${describe(el, st)} for target "${st.target.id}".`
            + (hint ? ` Did you mean "${hint}"?` : ''),
        );

        return;
    }

    const specs = definition.spec.args ?? {};

    for (const [key, value] of Object.entries(parsed.args)) {
        const spec = specs[key];

        if (!spec) {
            const allowed = Object.keys(specs);
            const hint = suggest(key, allowed);

            errors.push(
                `Slot "${parsed.name}" has no argument "${key}" (${describe(el, st)}).`
                + (hint
                    ? ` Did you mean "${hint}"?`
                    : allowed.length
                        ? ` Allowed: ${allowed.join(', ')}.`
                        : ' It takes no arguments.'),
            );

            continue;
        }

        if (spec.unsupported) {
            warn(st, `"${parsed.name} ${key}" is ignored by ${st.target.id}: ${spec.unsupported}`);
            continue;
        }

        const text = value === true ? '' : value;

        if (spec.type === 'number' && !/^\d+$/.test(text as string)) {
            errors.push(`"${parsed.name} ${key}" needs a whole number, got "${text}" (${describe(el, st)}).`);
        } else if (spec.type === 'boolean' && value !== true && !['true', 'false'].includes(text as string)) {
            errors.push(`"${parsed.name} ${key}" is true or false, got "${text}" (${describe(el, st)}).`);
        } else if (spec.type === 'string') {
            if (value === true) {
                errors.push(`"${parsed.name} ${key}" needs a value: ${key}:<value> (${describe(el, st)}).`);
            } else if (spec.values && !spec.values.includes(text as string)) {
                errors.push(
                    `"${parsed.name} ${key}:${text}" is not valid. Use one of: ${spec.values.join(', ')} (${describe(el, st)}).`,
                );
            } else if (spec.pattern && !new RegExp(spec.pattern).test(text as string)) {
                errors.push(`"${parsed.name} ${key}:${text}" does not match ${spec.pattern} (${describe(el, st)}).`);
            }
        }
    }
}

// ---- Loops and paginations -------------------------------------------------

function bindLoops(slots: HtmlElement[], st: State, errors: string[]): void {
    const loops: Loop[] = [];
    const paginations: HtmlElement[] = [];

    for (const el of slots) {
        const name = parseSlot(slotValue(el, st)!).name;
        const spec = st.target.slots[name]?.spec;

        if (spec?.loop) {
            const loop = { el, paginations: [] };

            loops.push(loop);
            st.loops.set(el, loop);
        }

        if (spec?.bindsToLoop) {
            paginations.push(el);
        }
    }

    for (const el of paginations) {
        const args = parseSlot(slotValue(el, st)!).args;

        const byId = typeof args.for === 'string'
            ? loops.find((loop) => parseSlot(slotValue(loop.el, st)!).args.id === args.for)
            : undefined;

        if (typeof args.for === 'string' && !byId) {
            errors.push(`"pagination for:${args.for}" matches no loop with id:${args.for}.`);
            continue;
        }

        // Enclosing loop, else the closest one before it, else the first after it.
        const owner = byId
            ?? loops.filter((loop) => contains(loop.el, el)).pop()
            ?? [...loops].reverse().find((loop) => slots.indexOf(loop.el) < slots.indexOf(el))
            ?? loops.find((loop) => slots.indexOf(loop.el) > slots.indexOf(el));

        if (!owner) {
            errors.push('A "pagination" slot needs a "posts" (or "comments") slot to paginate.');
            continue;
        }

        owner.paginations.push(el);
        st.paginationOwner.set(el, owner);
    }
}

interface Range {
    start: number;
    end: number;
    loop: Loop;
}

/** Sibling ranges where a loop and its outside paginations meet. */
function findRanges(nodes: HtmlNode[], st: State): Range[] {
    const ranges: Range[] = [];

    const indexOf = (target: HtmlElement): number => nodes.findIndex(
        (node) => isElement(node) && (node === target || contains(node, target)),
    );

    for (const loop of st.loops.values()) {
        const outside = loop.paginations.filter((item) => !contains(loop.el, item));

        if (outside.length === 0) {
            continue;
        }

        const loopIndex = indexOf(loop.el);
        const others = outside.map(indexOf).filter((index) => index >= 0);

        if (loopIndex < 0 || others.length === 0) {
            continue;
        }

        const all = [loopIndex, ...others];

        if (all.every((index) => index === loopIndex)) {
            continue; // They only meet deeper down.
        }

        const range = {
            start: Math.min(...all),
            end: Math.max(...all),
            loop,
        };

        if (ranges.some((other) => range.start <= other.end && other.start <= range.end)) {
            throw new SlotError(
                'Two loops share overlapping pagination. Give each "posts" an id:<name> '
                + 'and each "pagination" a for:<name>.',
                st.options.source,
            );
        }

        ranges.push(range);
    }

    return ranges;
}

// ---- Compilation -----------------------------------------------------------

function compileNodes(nodes: HtmlNode[], scope: string, st: State): string {
    const chunks: string[] = [];
    const ranges = findRanges(nodes, st);

    let buffer: HtmlNode[] = [];

    const flush = (): void => {
        const html = buffer.map(serializeNode).join('').trim();

        buffer = [];

        if (html) {
            chunks.push(st.target.wrapStatic(html));
        }
    };

    for (let index = 0; index < nodes.length; index++) {
        const range = ranges.find((item) => item.start === index);

        if (range) {
            flush();
            st.wrapped.add(range.loop.el);

            const inner = nodes
                .slice(range.start, range.end + 1)
                .map((node) => compileNodes([node], scope, st))
                .filter(Boolean)
                .join('\n\n');

            chunks.push(
                st.target.wrapLoop(
                    makeContext(range.loop.el, scope, st),
                    inner,
                ),
            );

            index = range.end;
            continue;
        }

        const node = nodes[index];

        if (isText(node)) {
            if ((node as any).value.trim() || buffer.length > 0) {
                buffer.push(node);
            }

            continue;
        }

        if (!isElement(node) || st.consumed.has(node)) {
            continue; // Comments and skipped elements.
        }

        if (st.overrides.has(node) || containsSlot(node, st)) {
            flush();
            chunks.push(compileElement(node, scope, st));
        } else {
            buffer.push(node);
        }
    }

    flush();

    return chunks.filter(Boolean).join('\n\n');
}

function compileElement(el: HtmlElement, scope: string, st: State): string {
    const override = st.overrides.get(el);

    if (override) {
        return override();
    }

    const value = slotValue(el, st);

    if (value !== undefined) {
        const parsed = parseSlot(value);
        const definition = st.target.slots[parsed.name];

        st.used.add(parsed.name);

        const spec = definition.spec;

        if (spec.scopes && !spec.scopes.includes(scope)) {
            throw new SlotError(
                `Slot "${parsed.name}" is only valid inside: ${spec.scopes.join(', ')} `
                + `(found in "${scope}", ${describe(el, st)}).`,
                st.options.source,
            );
        }

        return definition.run(makeContext(el, scope, st));
    }

    if (containsSlot(el, st)) {
        const inner = compileNodes(childNodesOf(el), scope, st);

        return st.target.structural(el, inner, {
            classes: classList(el),
            id: getAttr(el, 'id'),
            warn: (message) => warn(st, message),
        });
    }

    return st.target.wrapStatic(serializeNode(el));
}

function findDescendants(
    el: HtmlElement,
    predicate: (item: HtmlElement) => boolean,
): HtmlElement[] {
    const found: HtmlElement[] = [];

    walkElements(childNodesOf(el), (item) => {
        if (predicate(item)) {
            found.push(item);
        }
    });

    return found;
}

function makeContext(el: HtmlElement, scope: string, st: State): SlotContext {
    const raw = slotValue(el, st) ?? '';
    const slot = parseSlot(raw);
    const loop = st.loops.get(el);
    const owner = st.paginationOwner.get(el);

    const text = (name: string): string | undefined => {
        const value = slot.args[name];

        return typeof value === 'string' ? value : undefined;
    };

    return {
        slot,
        el,
        tag: el.tagName,
        scope,
        route: st.options.route,
        source: st.options.source,

        str: (name, fallback) => text(name) ?? fallback,

        num: (name, fallback) => {
            const value = text(name);

            return value === undefined ? fallback : Number(value);
        },

        bool: (name, fallback = false) => {
            const value = slot.args[name];

            if (value === undefined) {
                return fallback;
            }

            return value === true || value === 'true';
        },

        has: (name) => slot.args[name] !== undefined,

        classes: classList(el),
        id: getAttr(el, 'id'),
        attr: (name) => getAttr(el, name),
        slotAttribute: st.attribute,
        attributes: (opts) => serializeAttributes(el, [st.attribute, ...EDITOR_ATTRIBUTES, ...(opts?.omit ?? [])]),

        children: (next) => compileNodes(childNodesOf(el), next ?? scope, st),
        childrenOf: (target, next) => compileNodes(childNodesOf(target), next ?? scope, st),
        compileElement: (target, next) => compileElement(target, next ?? scope, st),

        ownText: () => childNodesOf(el)
            .filter(isText)
            .map((node) => node.value)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim(),

        find: (name) => findDescendants(el, (item) => {
            const value = slotValue(item, st);

            return value !== undefined && parseSlot(value).name === name;
        }),

        findItem: (name, fallbackTags) => {
            const marked = findDescendants(el, (item) => {
                const value = slotValue(item, st);

                return value !== undefined && parseSlot(value).name === name;
            });

            if (marked.length > 0) {
                return marked[0];
            }

            return findDescendants(el, (item) => fallbackTags.includes(item.tagName))[0] ?? null;
        },

        override: (target, markup) => {
            st.overrides.set(target, markup);
        },

        consume: (target) => {
            st.consumed.add(target);
        },

        wrappedByLoop: st.wrapped.has(el),
        linked: st.linked.has(el),
        link: (target) => {
            st.linked.add(target);
        },
        paginations: loop ? loop.paginations : [],
        loopIndex: [...st.loops.keys()].indexOf(el),
        usedSlots: st.used,
        loopName: owner ? parseSlot(slotValue(owner.el, st)!).name : null,

        report: (key, value) => {
            st.reports[key] = value;
        },

        warn: (message) => warn(st, message),

        fail: (message) => {
            throw new SlotError(`${message} (${describe(el, st)})`, st.options.source);
        },
    };
}

// ---- Entry -----------------------------------------------------------------

/**
 * Compile server-rendered, semantic HTML into template markup of a target.
 *
 *   - an element without `data-slot` and without slots inside is kept as is;
 *   - an element that holds slots keeps its tag and classes;
 *   - an element with `data-slot` is replaced by what the slot's function of
 *     the target returns (a WordPress block, ...).
 *
 * Problems stop the compile with a SlotError (printed in red).
 */
export function compileSemanticHtml(
    html: string,
    options: CompileOptions,
): CompileResult {
    try {
        return compile(html, options);
    } catch (error) {
        if (error instanceof SlotError) {
            printSlotError(error);
        }

        throw error;
    }
}

function compile(html: string, options: CompileOptions): CompileResult {
    const { target, route } = options;

    const st: State = {
        target,
        options,
        attribute: options.slotAttribute ?? target.slotAttribute,
        overrides: new Map(),
        consumed: new Set(),
        used: new Set(),
        loops: new Map(),
        paginationOwner: new Map(),
        wrapped: new Set(),
        linked: new Set(),
        warned: new Set(),
        reports: {},
        hasSlot: new WeakMap(),
    };

    const roots = parseHtmlFragment(html);

    walkElements(roots, (el) => {
        for (const name of EDITOR_ATTRIBUTES) {
            removeAttr(el, name);
        }
    });

    // Validate every slot first, so one run lists every mistake.
    const slots = collectSlots(roots, st);
    const errors: string[] = [];

    for (const el of slots) {
        validateSlot(el, parseSlot(slotValue(el, st)!), st, errors);
    }

    if (errors.length === 0) {
        bindLoops(slots, st, errors);
    }

    if (errors.length > 0) {
        throw new SlotError(
            `${errors.length} slot problem(s):\n  - ${errors.join('\n  - ')}`,
            options.source,
        );
    }

    let markup = compileNodes(roots, 'page', st);

    for (const loop of st.loops.values()) {
        const outside = loop.paginations.filter((item) => !contains(loop.el, item));

        if (outside.length > 0 && !st.wrapped.has(loop.el)) {
            throw new SlotError(
                `The pagination of ${describe(loop.el, st)} could not be placed next to it.`,
                options.source,
            );
        }
    }

    if (
        target.autoParts
        && route.kind === 'template'
        && options.autoParts !== false
        && !st.used.has('part')
    ) {
        markup = [
            target.partReference(target.autoParts.before, route),
            markup,
            target.partReference(target.autoParts.after, route),
        ].filter(Boolean).join('\n\n');
    }

    return {
        markup: `${markup}\n`,
        slots: [...st.used],
        reports: st.reports,
    };
}

export type { SlotDefinition };
