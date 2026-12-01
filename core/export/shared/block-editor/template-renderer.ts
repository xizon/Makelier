
import { h, type ComponentType } from 'preact';
import renderToString from 'preact-render-to-string';

import type {
    AttributeValues,
    BlockConfig,
} from '../../../utils/types.ts';

/**
 * Render a component Template to an HTML string.
 *
 * The same renderer is shared by WordPress Export and HTML Editor Export.
 */
export function renderTemplateToString(
    Template: ComponentType<any>,
    attributes: AttributeValues,
    config: BlockConfig,
): string {
    const childrenConfig = config?.attributes?.children;

    if (
        childrenConfig?.type !== 'html' ||
        typeof attributes.children !== 'string'
    ) {
        return renderToString(
            h(Template, attributes),
        );
    }

    const marker = 'MAKELIER_HTML_CHILDREN_MARKER';

    const html = renderToString(
        h(Template, {
            ...attributes,
            children: marker,
        }),
    );

    return html.replace(
        marker,
        attributes.children,
    );
}
