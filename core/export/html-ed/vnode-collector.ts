import {
    options,
    type VNode,
} from 'preact';

import type {
    AttributeValues,
} from '../../utils/types.ts';

import type {
    BlockInstanceCollector,
} from '../shared/block-editor/block-instance-collector.ts';

/*

const collector = new BlockInstanceCollector();

for (const block of blocks) {
    const module = await server.ssrLoadModule(
        block.templatePath,
    );

    collector.registerTemplate(
        block.componentName,
        module.Template,
        block.config,
    );
}

const body = withBlockInstanceCollection(
    collector,
    () => render(h(Page, {})),
);

const instances = collector.getInstances();
*/

/**
 * Collect Block instances during Preact rendering.
 *
 * The original Preact VNode hook is preserved and restored
 * after the rendering operation.
 */
export function withBlockInstanceCollection<T>(
    collector: BlockInstanceCollector,
    render: () => T,
): T {
    const previousVNodeHook = options.vnode;

    options.vnode = (vnode: VNode) => {
        previousVNodeHook?.(vnode);

        collector.collectVNode(
            vnode.type,
            vnode.props as AttributeValues,
        );
    };

    try {
        return render();
    } finally {
        options.vnode = previousVNodeHook;
    }
}