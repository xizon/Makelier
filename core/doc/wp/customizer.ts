import type {
    BlockAttributeConfig,
    ThemeProject
} from '../../utils/types.ts';



import type {
    DocCustomizerAttribute,
    DocCustomizerComponent,
    DocCustomizerPage,
} from '../../utils/types.ts';

import {
    humanizeLabel
} from '../../utils/helper.ts';


type AttributeConfigWithUi = BlockAttributeConfig & {
    ui?: string;
};



function getAttribute(
    name: string,
    rawConfig: BlockAttributeConfig,
): DocCustomizerAttribute {
    const config = rawConfig as AttributeConfigWithUi;

    const attribute: DocCustomizerAttribute = {
        name,
        label: config.label || humanizeLabel(name),
        help: config.help,
        ui: config.ui,
        defaultValue: config.default,
        options: config.enum,
    };

    if (config.properties) {
        attribute.properties = Object.entries(config.properties)
            .map(([key, property]) => getAttribute(key, property));
    }

    if (config.items) {
        attribute.items = getAttribute(
            'item',
            config.items,
        );
    }

    return attribute;
}

export function generateCustomizerPages(
    project: ThemeProject,
): DocCustomizerPage[] {
    const definitions = new Map(
        project.project.blocks.map((definition) => [
            definition.name,
            definition,
        ]),
    );

    const sourcePages = new Map(
        project.pages.map((source) => [
            source.page.htmlFileName,
            source.page,
        ]),
    );

    return project.project.pages.map((editorPage) => {
        const sourcePage = sourcePages.get(editorPage.path);

        const slug = sourcePage?.slug
            || editorPage.path.replace(/^.*\//, '').replace(/\.html$/, '');

        const pageTitle = sourcePage?.seo.title?.trim()
            || (slug === 'index' ? 'Home' : humanizeLabel(slug));

        const components: DocCustomizerComponent[] = [];

        for (const instance of editorPage.blocks) {
            const definition = definitions.get(instance.name);

            if (!definition) {
                continue;
            }

            const attributes = Object.entries(
                definition.config.attributes ?? {},
            ).map(([name, config]) => getAttribute(name, config));

            if (attributes.length === 0) {
                continue;
            }

            components.push({
                id: instance.id,
                title: definition.title || humanizeLabel(instance.name),
                description: definition.manifest.description,
                attributes,
            });
        }

        return {
            id: slug,
            title: pageTitle,
            components,
        };
    }).filter((page) => page.components.length > 0);
}