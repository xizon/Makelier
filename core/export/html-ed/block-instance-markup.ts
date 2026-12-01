import {
    parseFragment,
    serialize,
    type DefaultTreeAdapterMap,
} from 'parse5';

import type {
    CollectedBlockInstance,
} from '../shared/block-editor/block-instance-collector.ts';

import type {
    DiscoveredBlock,
} from '../shared/block-editor/ed-types.ts';

/**
 * Inject Editor instance IDs into rendered Block root elements.
 */
export function injectBlockInstanceIds(
    html: string,
    instances: CollectedBlockInstance[],
    blocks: DiscoveredBlock[],
): string {
    const fragment = parseFragment(html);

    const blockMap = new Map(
        blocks.map((block) => [
            block.manifest.name,
            block.componentName,
        ]),
    );

    const instancesByName = new Map<
        string,
        CollectedBlockInstance[]
    >();

    for (const instance of instances) {
        const list = instancesByName.get(instance.name) ?? [];

        list.push(instance);

        instancesByName.set(instance.name, list);
    }

    const counters = new Map<string, number>();

    function visit(
        node: DefaultTreeAdapterMap['node'],
    ): void {
        if ('tagName' in node && 'attrs' in node) {
            const componentAttr = node.attrs.find(
                (attr) => attr.name === 'data-component',
            );

            if (componentAttr) {
                const componentName = blockMap.get(
                    componentAttr.value,
                );

                if (componentName) {
                    const list = instancesByName.get(componentName) ?? [];
                    const index = counters.get(componentName) ?? 0;
                    const instance = list[index];

                    if (!instance) {
                        throw new Error(
                            `[Makelier] No collected instance found for "${componentName}".`,
                        );
                    }

                    const existingIdAttr = node.attrs.find(
                        (attr) => attr.name === 'data-mkl-block-id',
                    );

                    if (existingIdAttr) {
                        existingIdAttr.value = instance.id;
                    } else {
                        node.attrs.push({
                            name: 'data-mkl-block-id',
                            value: instance.id,
                        });
                    }

                    counters.set(componentName, index + 1);
                }
            }
        }

        if ('childNodes' in node) {
            for (const child of node.childNodes) {
                visit(child);
            }
        }
    }

    visit(fragment);

    // Validate that every collected instance was matched.
    for (const [name, list] of instancesByName) {
        const matched = counters.get(name) ?? 0;

        if (matched !== list.length) {
            throw new Error(
                `[Makelier] Block instance mismatch for "${name}": `
                + `${list.length} collected, ${matched} rendered.`,
            );
        }
    }

    return serialize(fragment);
}