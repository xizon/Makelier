import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { toLabel } from '../../core/utils/helper.ts';

import {
    copyExternalScripts,
    getExternalLibraries,
} from '../../core/block-editor/external-libs.ts';

import { buildCustomizerPreview } from './build-browser.ts';
import { createSolidPng } from './png.ts';
import { phpString, phpValue } from './php-export.ts';
import { THEME_SITE_DIR } from './html-localizer.ts';
import { generatePot } from './i18n.ts';
import { resolveThemeInfo } from './theme-info.ts';

import {
    collectThemeProject,
} from './project-collector.ts';

import {
    generateWordPressDocumentation,
} from '../../core/doc/wp/generator.ts';

import type {
    SiteContext,
    ThemeInfo,
    ThemePage,
    ThemePageMeta,
    ThemeProject
} from '../../core/utils/types.ts';

const stubsDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    'stubs',
);

/** Files and folders of dist/ that are not part of the site itself. */
const SKIPPED_DIST_ENTRIES = new Set([
    'html-editor',
    '.vite',
    'manifest.json',
    'cross-site-assets.json',
    '.DS_Store',
]);

// ---- Small helpers ------------------------------------------------------

function write(file: string, content: string | Buffer): void {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

/** Fill the placeholders of a stub. */
function fill(text: string, info: ThemeInfo, php: boolean): string {
    const title = php ? phpString(info.title).slice(1, -1) : info.title;

    return text
        .replace(/__PFX__/g, info.phpPrefix)
        .replace(/__CONST__/g, info.constPrefix)
        .replace(/__CLS__/g, info.classPrefix)
        .replace(/__DOMAIN__/g, info.slug)
        .replace(/__TITLE__/g, title);
}

/** Copy every stub (PHP, templates, parts, controls script) into the theme. */
function copyStubs(themeDir: string, info: ThemeInfo): void {
    const walk = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const source = path.join(dir, entry.name);

            if (entry.isDirectory()) {
                walk(source);
                continue;
            }

            const relative = path.relative(stubsDir, source);
            const isPhp = source.endsWith('.php');
            const isJs = source.endsWith('.js') || source.endsWith('.css');

            const text = fs.readFileSync(source, 'utf8');

            // The browser files have no placeholders.
            write(
                path.join(themeDir, relative),
                isJs ? text : fill(text, info, isPhp),
            );
        }
    };

    walk(stubsDir);
}

function copyDist(distDir: string, target: string): number {
    let count = 0;

    const walk = (from: string, to: string, top: boolean): void => {
        for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
            if (top && SKIPPED_DIST_ENTRIES.has(entry.name)) {
                continue;
            }

            if (entry.name === '.DS_Store') {
                continue;
            }

            const source = path.join(from, entry.name);
            const destination = path.join(to, entry.name);

            if (entry.isDirectory()) {
                walk(source, destination, false);
            } else if (!(top && entry.name.endsWith('.html'))) {
                fs.mkdirSync(to, { recursive: true });
                fs.copyFileSync(source, destination);
                count++;
            }
        }
    };

    walk(distDir, target, true);

    return count;
}

function themeHref(href: string): string {
    return `${THEME_SITE_DIR}/${href.replace(/^\.\//, '')}`;
}

function pageMeta(seo: Record<string, unknown>): ThemePageMeta[] {
    const meta: ThemePageMeta[] = [];

    for (const [key, raw] of Object.entries(seo)) {
        if (!raw || ['lang', 'title', 'canonical'].includes(key)) {
            continue;
        }

        const content = Array.isArray(raw) ? raw.join(', ') : String(raw);

        if (content.trim()) {
            meta.push({
                attr: key.startsWith('og:') ? 'property' : 'name',
                key,
                content,
            });
        }
    }

    return meta;
}

function createPages(project: ThemeProject): ThemePage[] {
    return project.pages.map(({ page, plan, cssHrefs, jsHrefs }) => ({
        slug: page.slug,
        wpSlug: plan.wpSlug,
        template: plan.route.template,
        title: page.seo.title?.trim()
            || (page.slug === 'index' ? 'Home' : toLabel(plan.wpSlug)),
        file: page.htmlFileName,
        front: plan.route.front,
        bodyClass: page.bodyClass,
        css: cssHrefs.map(themeHref),
        js: jsHrefs.map(themeHref),
        meta: pageMeta(page.seo),
    }));
}

// ---- Generated files ----------------------------------------------------

function generatePagesPhp(
    info: ThemeInfo,
    pages: ThemePage[],
    externals: { handle: string; file: string; ver: string }[],
    hash: string,
): string {
    const registry = Object.fromEntries(
        pages.map(({ slug, ...rest }) => [slug, {
            wp_slug: rest.wpSlug,
            title: rest.title,
            file: rest.file,
            front: rest.front,
            body_class: rest.bodyClass,
            css: rest.css,
            js: rest.js,
            meta: rest.meta,
        }]),
    );

    return `<?php
/**
 * Exported pages. Generated by Makelier. Do not edit manually.
 *
 * @package ${info.slug}
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The exported pages, by slug.
 *
 * @return array[]
 */
function ${info.phpPrefix}_pages() {
	return ${phpValue(registry, 1)};
}

/**
 * External libraries (plain scripts) the pages need.
 *
 * @return array[]
 */
function ${info.phpPrefix}_externals() {
	return ${phpValue(externals, 1)};
}

/**
 * Identifies this export: saved page HTML made for another export is ignored.
 *
 * @return string
 */
function ${info.phpPrefix}_export_hash() {
	return ${phpString(hash)};
}
`;
}

/** inc/semantic-pages.php: assets and settings of the pages made into templates. */
export function generateSemanticPagesPhp(
    info: ThemeInfo,
    templates: ThemeProject['templates'],
): string {
    const registry = Object.fromEntries(
        templates.map((item) => [
            `${item.route.kind === 'part' ? 'part' : 'template'}:${item.route.name}`,
            {
                kind: item.route.kind === 'part' ? 'part' : 'template',
                body_class: item.page.bodyClass,
                css: item.cssHrefs.map(themeHref),
                js: item.jsHrefs.map(themeHref),
            },
        ]),
    );

    const counts = Object.fromEntries(
        templates
            .filter((item) => item.mainQueryPerPage !== undefined)
            .map((item) => [item.route.name, item.mainQueryPerPage]),
    );

    return `<?php
/**
 * Pages exported as templates and parts. Generated by Makelier. Do not edit manually.
 *
 * @package ${info.slug}
 */

if ( ! defined( 'ABSPATH' ) ) {
\texit;
}

/**
 * Assets of the templates and parts made from semantic HTML,
 * by "template:<name>" / "part:<name>".
 *
 * @return array[]
 */
function ${info.phpPrefix}_semantic_pages() {
\treturn ${phpValue(registry, 1)};
}

/**
 * Posts per page of the templates that use the main query, by template name.
 *
 * @return int[]
 */
function ${info.phpPrefix}_semantic_per_page() {
\treturn ${phpValue(counts, 1)};
}
`;
}

function generatePattern(info: ThemeInfo, page: ThemePage): string {
    return `<?php
/**
 * Title: ${page.title} (exported page)
 * Slug: ${info.slug}/page-${page.slug}
 * Description: The exported "${page.slug}" page. Edited in Appearance > Customize.
 * Inserter: no
 *
 * @package ${info.slug}
 */

?>
<!-- wp:html -->
<?php echo ${info.phpPrefix}_render_page( ${phpString(page.slug)} ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Trusted export HTML. ?>
<!-- /wp:html -->
`;
}

function generatePageTemplate(info: ThemeInfo, page: ThemePage): string {
    return `<!-- wp:pattern {"slug":"${info.slug}/page-${page.slug}"} /-->\n`;
}

function generateStyleCss(info: ThemeInfo): string {
    const year = new Date().getFullYear();

    return `/*
Theme Name: ${info.title}
Author: ${info.author}
${info.authorUri ? `Author URI: ${info.authorUri}\n` : ''}Description: ${info.description}
Requires at least: ${info.requiresWp}
Tested up to: ${info.testedUpTo}
Requires PHP: ${info.requiresPhp}
Version: ${info.version}
License: GNU General Public License v2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html
Text Domain: ${info.slug}
Domain Path: /languages
Tags: one-column, custom-colors, editor-style, full-site-editing, block-patterns, theme-options, translation-ready

Copyright (C) ${year} ${info.author}
*/
`;
}

function generateReadme(info: ThemeInfo, pages: ThemePage[]): string {
    return `=== ${info.title} ===
Contributors: ${info.author}
Requires at least: ${info.requiresWp}
Tested up to: ${info.testedUpTo}
Requires PHP: ${info.requiresPhp}
Stable tag: ${info.version}
License: GNU General Public License v2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

${info.description}

== Description ==

A block theme generated by Makelier. It follows the structure of Twenty Twenty-Five
(theme.json, templates, parts, patterns) and adds a Customizer panel for each page:
every Block of the page is a section, every attribute a control.

Pages: ${pages.map((page) => page.title).join(', ')}.

== Installation ==

1. Upload the theme folder (as a .zip) in Appearance > Themes > Add New Theme.
2. Activate it. One page per exported page is created, the home page becomes the front page, and a "Blog" page is set as the Posts page.
3. Edit the content in Appearance > Customize.
4. To translate the theme, copy languages/${info.slug}.pot to <locale>.po, translate it and save the <locale>.mo next to it.

== Changelog ==

= ${info.version} =
* Generated by Makelier.
`;
}

function generateThemeJson(): string {
    return `${JSON.stringify({
        $schema: 'https://schemas.wp.org/trunk/theme.json',
        version: 3,
        settings: {
            appearanceTools: true,
            layout: {
                contentSize: '645px',
                wideSize: '1340px',
            },
        },
        styles: {
            // The exported pages bring their own spacing.
            spacing: {
                blockGap: '0',
            },
        },
        templateParts: [
            { name: 'header', title: 'Header', area: 'header' },
            { name: 'footer', title: 'Footer', area: 'footer' },
        ],
    }, null, '\t')}\n`;
}

// ---- Export ---------------------------------------------------------------

/**
 * Write the theme files from an already collected project.
 */
export async function writeTheme(options: {
    siteRoot: string;
    projectRoot: string;
    site: SiteContext;
    distDir: string;
    info: ThemeInfo;
    themeDir: string;
    project: ThemeProject;
}): Promise<void> {
    const {
        siteRoot,
        projectRoot,
        site,
        distDir,
        info,
        themeDir,
        project,
    } = options;

    // Remove the previous export to prevent stale files.
    fs.rmSync(themeDir, { recursive: true, force: true });
    fs.mkdirSync(themeDir, { recursive: true });

    // 1. Fixed files: PHP, fallback templates and parts, controls script.
    copyStubs(themeDir, info);

    // 2. The built site (CSS, JS chunks, images, fonts).
    const fileCount = copyDist(
        distDir,
        path.join(themeDir, THEME_SITE_DIR),
    );

    // 3. External libraries (plain scripts that set a global).
    copyExternalScripts(siteRoot, themeDir);

    const externals = getExternalLibraries(siteRoot).map((library) => ({
        handle: library.name.replace(/[^a-zA-Z0-9_-]/g, '-'),
        file: `assets/js/${library.fileName}`,
        ver: library.ver,
    }));

    // 4. Customizer live-preview script.
    await buildCustomizerPreview(path.join(themeDir, 'assets', 'js'));

    // 5. Data: the HTML Editor project and the exported pages.
    write(
        path.join(themeDir, 'data', 'project.json'),
        `${JSON.stringify(project.project, null, 2)}\n`,
    );

    for (const item of project.pages) {
        write(
            path.join(themeDir, 'data', 'pages', `${item.page.slug}.html`),
            item.body,
        );
    }

    // 6. Pages: registry, templates and patterns.
    const pages = createPages(project);

    write(
        path.join(themeDir, 'inc', 'pages.php'),
        generatePagesPhp(info, pages, externals, project.hash),
    );

    for (const page of pages) {
        write(
            path.join(themeDir, 'patterns', `page-${page.slug}.php`),
            generatePattern(info, page),
        );

        write(
            path.join(themeDir, page.template),
            generatePageTemplate(info, page),
        );
    }

    // 6b. Templates and parts compiled from semantic HTML. They replace the
    // fallback stubs with the same name (templates/single.html, ...).
    for (const item of project.templates) {
        write(path.join(themeDir, item.route.template), item.markup);
    }

    write(
        path.join(themeDir, 'inc', 'semantic-pages.php'),
        generateSemanticPagesPhp(info, project.templates),
    );

    // 7. Translation template. Strings are English; no language is bundled.
    write(
        path.join(themeDir, 'languages', `${info.slug}.pot`),
        generatePot(themeDir, info),
    );

    // 8. Theme files, as in Twenty Twenty-Five.
    write(path.join(themeDir, 'style.css'), generateStyleCss(info));
    write(path.join(themeDir, 'theme.json'), generateThemeJson());
    write(path.join(themeDir, 'readme.txt'), generateReadme(info, pages));
    write(
        path.join(themeDir, 'screenshot.png'),
        createSolidPng(1200, 900, [32, 32, 36]),
    );

    // 9. Documentation.
    await generateWordPressDocumentation({
        projectRoot,
        site,
        info,
        themeDir,
        project,
    });


    console.log(
        `[Makelier] Exported WordPress theme "${info.title}" `
        + `(${pages.length} page(s), ${project.templates.length} template(s)/part(s), `
        + `${fileCount} site file(s)) to: ${themeDir}`,
    );

    
}

/**
 * Export a Site as a WordPress block theme with Customizer support.
 *
 * Output: <site>/dist-wp-theme/<slug>/
 */
export async function exportWordPressTheme(
    site: SiteContext,
    projectRoot: string,
): Promise<{ info: ThemeInfo; themeDir: string }> {
    const info = resolveThemeInfo(site);
    const themeDir = path.join(site.root, 'dist-wp-theme', info.slug);

    const project = await collectThemeProject({ projectRoot, site });

    await writeTheme({
        siteRoot: site.root,
        projectRoot,
        site,
        distDir: site.paths.dist,
        info,
        themeDir,
        project,
    });

    return { info, themeDir };
}
