
import {
    serialize,
} from 'parse5';

import {
    parseHtml,
    printHtml,
} from '../../engines/html-formatter/index.ts';

import {
    humanizeLabel,
} from '../../utils/helper.ts';

import type {
    DocDynamicPage,
    DocDynamicComponent,
    DiscoveredBlock,
    RenderedEditorPage,
} from '../../utils/types.ts';


function getPageTitle(page: RenderedEditorPage['page']): string {
    if (page.slug === 'index') {
        return 'Home';
    }

    return page.seo.title?.trim()
        || humanizeLabel(page.slug);
}


function extractBlockHtml(
    body: string,
    blockId: string,
): string {
    const fragment = parseHtml(body, {
        documentMode: 'fragment',
    });

    let result = '';

    function visit(node: any): void {
        if (
            node.tagName &&
            node.attrs
        ) {
            const id = node.attrs.find(
                (attr: { name: string; value: string }) =>
                    attr.name === 'data-block-id',
            )?.value;

            if (id === blockId) {
                result = serialize(node);
                return;
            }
        }

        if (node.childNodes) {
            for (const child of node.childNodes) {
                if (result) {
                    return;
                }

                visit(child);
            }
        }
    }

    visit(fragment);

    if (!result) {
        return '';
    }

    return printHtml(
        parseHtml(result, {
            documentMode: 'fragment',
        }),
    ).trim();
}


/**
 * Generate HTML Editor documentation from actual SSR page output.
 */
export function generateHtmlEditorPages(
    renderedPages: RenderedEditorPage[],
    blocks: DiscoveredBlock[] = [],
): DocDynamicPage[] {
    const blockDefinitions = new Map(
        blocks.map((block) => [
            block.componentName,
            block,
        ]),
    );

    return renderedPages.map((renderedPage): DocDynamicPage => {
        const components: DocDynamicComponent[] = [];

        const counters = new Map<string, number>();

        for (const instance of renderedPage.blockInstances) {
            const definition = blockDefinitions.get(
                instance.name,
            );

            if (!definition) {
                continue;
            }

            const count = (counters.get(instance.name) ?? 0) + 1;
            counters.set(instance.name, count);

            const baseTitle = definition.manifest.name?.trim()
                || humanizeLabel(instance.name);

            const html = extractBlockHtml(
                renderedPage.body,
                instance.id,
            );

            if (!html) {
                continue;
            }

            components.push({
                id: instance.id,
                title: count === 1
                    ? baseTitle
                    : `${baseTitle} ${count}`,
                description: definition.manifest.description ?? '',
                html,
            });
        }

        return {
            id: renderedPage.page.slug,
            title: getPageTitle(renderedPage.page),
            components,
        };
    });
}
