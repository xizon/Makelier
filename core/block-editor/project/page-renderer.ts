
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { h } from 'preact';
import renderToString from 'preact-render-to-string';

/*
Export HTML Editor
       │
       ▼
Generate Template Registry
       │
       ▼
Render Initial Pages
       │
       ▼
Write Editor Project
       │
       ▼
Load Editor
       │
       ▼
Select Block
       │
       ▼
Edit Attributes
       │
       ▼
Render Template (SSR)
       │
       ▼
Update Preview
*/

import type {
    DiscoveredBlock,
    EditorPage,
    PageDefinition,
    RenderEditorPagesOptions,
    ViteManifest,
} from '../../utils/types.ts';

import type {
    SiteContext,
} from '../../utils/types.ts';



import {
    renderDocument,
} from '../../processors/html-shell.ts';

import {
    BlockInstanceCollector,
} from '../block-instance-collector.ts';

import {
    withBlockInstanceCollection,
} from './vnode-collector.ts';

import {
    injectBlockInstanceIds,
} from './block-instance-markup.ts';


/**
 * Read the Vite build manifest.
 */
async function readBuildManifest(
    outDir: string,
): Promise<ViteManifest> {
    const candidates = [
        path.resolve(outDir, '.vite/manifest.json'),
        path.resolve(outDir, 'manifest.json'),
    ];

    for (const file of candidates) {
        if (fs.existsSync(file)) {
            return JSON.parse(
                await fs.promises.readFile(file, 'utf8'),
            ) as ViteManifest;
        }
    }

    throw new Error(
        '[Makelier] Vite manifest not found. '
        + 'Run the normal build before HTML Editor export.',
    );
}

/**
 * Read cross-site asset mappings.
 */
async function readCrossSiteAssets(
    outDir: string,
): Promise<Record<string, string>> {
    const file = path.resolve(
        outDir,
        'cross-site-assets.json',
    );

    if (!fs.existsSync(file)) {
        return {};
    }

    return JSON.parse(
        await fs.promises.readFile(file, 'utf8'),
    );
}

/**
 * Collect CSS and JavaScript assets for a page.
 */
function collectPageAssets(
    manifest: ViteManifest,
    page: PageDefinition,
): {
    js: string[];
    css: string[];
} {
    const entry = manifest[page.clientRel];

    if (!entry) {
        throw new Error(
            `[Makelier] No build assets for ${page.clientRel}`,
        );
    }

    const visited = new Set<string>();
    const css: string[] = [];

    function walkCss(key: string): void {
        if (visited.has(key)) {
            return;
        }

        visited.add(key);

        const chunk = manifest[key];

        if (!chunk) {
            return;
        }

        for (const href of chunk.css ?? []) {
            css.push(`./${href}`);
        }

        for (const imported of chunk.imports ?? []) {
            walkCss(imported);
        }
    }

    walkCss(page.clientRel);

    return {
        js: [`./${entry.file}`],
        css: [...new Set(css)],
    };
}



/**
 * Render website pages for HTML Editor.
 *
 * Reuses the existing Vite build assets and SSR page templates.
 * Block instances are collected during Preact rendering.
 */
export async function renderEditorPages(
    options: RenderEditorPagesOptions,
): Promise<EditorPage[]> {
    const {
        projectRoot,
        site,
        pages,
        blocks,
        onPageRendered,
    } = options;

    const outDir = site.paths.dist;

    const manifest = await readBuildManifest(outDir);
    const crossSiteAssets = await readCrossSiteAssets(outDir);

    const beautify = process.env.SYS_HTML_BEAUTIFY !== 'false';


    let server: Awaited<ReturnType<typeof createServer>> | undefined;
    const previousSite = process.env.SITE;
    process.env.SITE = site.name;
    
    try {

        
        server = await createServer({
            root: site.root,
            configFile: path.resolve(projectRoot, 'vite.config.ts'),
            server: { middlewareMode: true },
            appType: 'custom',
        });



        // Register actual component Template functions.
        // This allows the VNode collector to identify Block instances.
        const registeredBlocks = new Set<string>();

        for (const block of blocks) {
            const module = await server.ssrLoadModule(
                block.templatePath,
            );

            const Template = module.Template;

            if (typeof Template !== 'function') {
                throw new Error(
                    `[Makelier] Template export not found in "${block.templatePath}".`,
                );
            }

            if (registeredBlocks.has(block.componentName)) {
                throw new Error(
                    `[Makelier] Duplicate Block component "${block.componentName}".`,
                );
            }

            registeredBlocks.add(block.componentName);
        }

        const editorPages: EditorPage[] = [];

        // Render pages sequentially because Preact's VNode hook
        // is temporarily modified during each rendering operation.
        for (const page of pages) {
            const collector = new BlockInstanceCollector();

            // Register Templates for this page's collector.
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

            const pageModule = await server.ssrLoadModule(
                page.templatePath,
            );

            const Page = pageModule.default;

            if (typeof Page !== 'function') {
                throw new Error(
                    `[Makelier] Page component not found: ${page.templatePath}`,
                );
            }

            // Render the page and collect Block instances.
            const body = withBlockInstanceCollection(
                collector,
                () => renderToString(h(Page, {})),
            );

            const collected = collector.getInstances();

            // Resolve cross-site asset paths.
            const resolveAssetUrls = (html: string): string => html.replace(
                /\/@site\/[^"'\s<>]+/g,
                (url) => {
                    const outputPath = crossSiteAssets[url];

                    return outputPath
                        ? `./${outputPath}`
                        : url;
                },
            );

            // Keep non-editable props (JSX children, slides, ...) as HTML,
            // so the Editor can re-render a single Block without losing them.
            // Must run after rendering: the VNode hook is already restored.
            const slots = collector.encodeSlots(
                (vnode) => resolveAssetUrls(
                    renderToString(vnode as never),
                ),
            );

            const instances = collected.map((instance) => (
                slots[instance.id]
                    ? { ...instance, slots: slots[instance.id] }
                    : instance
            ));

            // Inject stable Editor IDs into the rendered HTML.
            const editorBody = injectBlockInstanceIds(
                body,
                instances,
                blocks,
            );

            const assets = collectPageAssets(
                manifest,
                page,
            );

            // Reuse Makelier's existing HTML document renderer.
            const documentHtml = renderDocument(
                {
                    seo: page.seo,
                    bodyClass: page.bodyClass,
                    siteTitle: site.config.name,
                    isIndex: page.slug === 'index',
                    body: editorBody,
                    cssHrefs: assets.css,
                    jsHrefs: assets.js,
                    beautify,
                },
                site,
            );

            const finalHtml = resolveAssetUrls(documentHtml);

            const outputFile = path.resolve(
                outDir,
                page.htmlFileName,
            );

            await fs.promises.mkdir(
                path.dirname(outputFile),
                { recursive: true },
            );

            await fs.promises.writeFile(
                outputFile,
                finalHtml,
                'utf8',
            );

            editorPages.push({
                path: page.htmlFileName,
                blocks: instances,
            });

            onPageRendered?.({
                page,
                body: resolveAssetUrls(editorBody),
                cssHrefs: assets.css,
                jsHrefs: assets.js,
                blockInstances: instances.map(({ id, name }) => ({
                    id,
                    name,
                })),
            });

            console.log(
                `[Makelier] HTML Editor rendered ${path.relative(site.root, outputFile)}`,
            );
        }

        return editorPages;
    } finally {
        await server?.close();

        if (previousSite === undefined) {
            delete process.env.SITE;
        } else {
            process.env.SITE = previousSite;
        }
    }
}
