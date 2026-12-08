
import type {
    DocSection,
    DocNavigationItem,
    DocDynamicPage,
} from '../../utils/types.ts';

export function createNavigation(
    sections: DocSection[],
    pages: {
        id: string;
        title: string;
        components: {
            id: string;
            title: string;
        }[];
    }[],
): DocNavigationItem[] {
    return sections.map((section, index) => {
        const item: DocNavigationItem = {
            id: section.id,
            title: `${String(index + 1)}. ${section.title}`,
        };

        if (
            section.id === 'customizing-pages' ||
            section.id === 'html-structure'
        ) {
            item.children = pages.map((page) => ({
                id: `page-${page.id}`,
                title: page.title,
                children: page.components.map((component) => ({
                    id: `component-${page.id}-${component.id}`,
                    title: component.title,
                })),
            }));
        }

        return item;
    });
}