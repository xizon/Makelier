import { isValidElement } from 'preact';

import type {
    AttributeValues,
    BlockConfig,
    BlockSlotHtml,
    BlockSlots,
} from '../../../utils/types.ts';


/**
 * A collected Block instance.
 */
export interface CollectedBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;
}


const IGNORED_PROPS = new Set([
    'data-component',
    'key',
    'ref',
    '__source',
    '__self',
]);

const MAX_SLOT_DEPTH = 8;

/**
 * True when a value is, or contains, a VNode (JSX).
 *
 * A VNode that has not been rendered yet can pass JSON.stringify, which
 * would store its internals as if they were an editable attribute.
 */
function containsVNode(value: unknown, depth = 0): boolean {
    if (isValidElement(value)) {
        return true;
    }

    if (depth >= MAX_SLOT_DEPTH || typeof value !== 'object' || !value) {
        return false;
    }

    return Object.values(value).some(
        (item) => containsVNode(item, depth + 1),
    );
}

/**
 * Collect Block instances during page rendering.
 *
 * Each collector belongs to a single page.
 */
export class BlockInstanceCollector {
    private instances: CollectedBlockInstance[] = [];

    private templates = new Map<
        Function,
        {
            name: string;
            config: BlockConfig;
        }
    >();

    private counters = new Map<string, number>();

    /**
     * Raw props of every instance, kept (by reference) so that
     * non-serializable props can be encoded after rendering.
     */
    private rawProps = new Map<string, AttributeValues>();

    /**
     * Collect a Block instance and return its generated ID.
     */
    collect(
        name: string,
        attributes: AttributeValues,
        rawProps?: AttributeValues,
    ): string {
        const count = (this.counters.get(name) ?? 0) + 1;

        this.counters.set(name, count);

        const id = `${name}-${String(count).padStart(3, '0')}`;

        // Store a JSON-safe snapshot of the original attributes.
        const snapshot = JSON.parse(
            JSON.stringify(attributes),
        ) as AttributeValues;

        this.instances.push({
            id,
            name,
            attributes: snapshot,
        });

        if (rawProps) {
            this.rawProps.set(id, rawProps);
        }

        return id;
    }


    /**
     * Keep only JSON-serializable attributes defined by Block Config.
     */
    private filterAttributes(
        attributes: AttributeValues,
        config: BlockConfig,
    ): AttributeValues {
        const result: AttributeValues = {};

        for (const [name, attributeConfig] of Object.entries(
            config.attributes ?? {},
        )) {
            // JSX is not an attribute value: it is kept as a slot.
            if (containsVNode(attributes[name])) {
                continue;
            }

            // 1. Explicit instance value takes priority.
            const value = attributes[name] !== undefined
                ? attributes[name]
                : attributeConfig.default;

            // 2. No explicit value and no schema default:
            //    leave it undefined so the Template's own
            //    destructuring default can take effect.
            if (value === undefined) {
                continue;
            }

            try {
                const serialized = JSON.stringify(value);

                if (serialized !== undefined) {
                    result[name] = JSON.parse(serialized);
                }
            } catch {
                // Skip values that cannot be serialized.
            }
        }

        return result;
    }


    /**
     * Get all collected Block instances.
     */
    getInstances(): CollectedBlockInstance[] {
        return JSON.parse(
            JSON.stringify(this.instances),
        ) as CollectedBlockInstance[];
    }

    /**
     * Register a Block Template component.
     */
    registerTemplate(
        name: string,
        Template: Function,
        config: BlockConfig,
    ): void {
        this.templates.set(Template, {
            name,
            config,
        });
    }

    /**
     * Resolve a Block name from its Template component.
     */
    getBlockName(
        Template: unknown,
    ): string | undefined {
        if (typeof Template !== 'function') {
            return undefined;
        }

        return this.templates.get(Template)?.name;
    }

    /**
     * Collect a Block instance from a Preact component VNode.
     */
    collectVNode(
        Template: unknown,
        attributes: AttributeValues,
    ): string | undefined {
        if (typeof Template !== 'function') {
            return undefined;
        }

        const block = this.templates.get(Template);

        if (!block) {
            return undefined;
        }

        return this.collect(
            block.name,
            this.filterAttributes(
                attributes,
                block.config,
            ),
            attributes,
        );
    }

    /**
     * Encode the props that are NOT editable attributes
     * (JSX children, slides, ...), keyed by instance ID.
     *
     * Call this AFTER the page has been rendered, so that rendering the
     * VNodes does not collect Block instances a second time.
     */
    encodeSlots(
        renderVNode: (vnode: unknown) => string,
    ): Record<string, BlockSlots> {
        const result: Record<string, BlockSlots> = {};

        for (const instance of this.instances) {
            const raw = this.rawProps.get(instance.id);

            if (!raw) {
                continue;
            }

            const slots: BlockSlots = {};

            for (const [key, value] of Object.entries(raw)) {
                if (
                    IGNORED_PROPS.has(key)
                    || Object.hasOwn(instance.attributes, key)
                ) {
                    continue;
                }

                const encoded = this.encodeSlotValue(
                    value,
                    renderVNode,
                    0,
                );

                if (encoded !== undefined) {
                    slots[key] = encoded;
                }
            }

            if (Object.keys(slots).length > 0) {
                result[instance.id] = slots;
            }
        }

        return result;
    }

    private encodeSlotValue(
        value: unknown,
        renderVNode: (vnode: unknown) => string,
        depth: number,
    ): unknown {
        if (
            value === undefined
            || value === null
            || typeof value === 'function'
            || typeof value === 'symbol'
            || depth > MAX_SLOT_DEPTH
        ) {
            return undefined;
        }

        if (isValidElement(value)) {
            return {
                $html: renderVNode(value),
            } satisfies BlockSlotHtml;
        }

        if (Array.isArray(value)) {
            return value.map(
                (item) => this.encodeSlotValue(
                    item,
                    renderVNode,
                    depth + 1,
                ) ?? null,
            );
        }

        if (typeof value === 'object') {
            const object: Record<string, unknown> = {};

            for (const [key, item] of Object.entries(value)) {
                const encoded = this.encodeSlotValue(
                    item,
                    renderVNode,
                    depth + 1,
                );

                if (encoded !== undefined) {
                    object[key] = encoded;
                }
            }

            return object;
        }

        return value;
    }

}