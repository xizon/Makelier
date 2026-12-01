import type {
    AttributeValues,
    BlockConfig,
} from '../../../utils/types.ts';


/**
 * A collected Block instance.
 */
export interface CollectedBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;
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
     * Collect a Block instance and return its generated ID.
     */
    collect(
        name: string,
        attributes: AttributeValues,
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

        for (const name of Object.keys(
            config.attributes ?? {},
        )) {
            if (!Object.hasOwn(attributes, name)) {
                continue;
            }

            const value = attributes[name];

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
        );
    }

}