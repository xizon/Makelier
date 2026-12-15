/**
 * Central type definitions for Makelier core.
 *
 * Every type that is shared between modules lives here, grouped by feature.
 * Types that are private to one module (not exported) stay next to the code
 * that uses them.
 *
 * This file only contains types: keep it free of runtime code and use
 * `import type` for third-party types.
 */

/*
 1. System configuration
 2. Site
 3. Component
 4. Page
 5. AI Agent index
 6. CLI
 7. Build & dev server
 8. Template engine
 9. HTML formatter
10. Image optimizer
11. CSS compatibility
12. Playground
13. Block Editor (shared)
14. Export: React app
15. Export: WordPress plugin
16. Export: HTML Editor
17. Export: WordPress theme
18. Semantic HTML
19. Documentation Generator
*/

import type { Project, SourceFile } from 'ts-morph';
import type { DefaultTreeAdapterMap } from 'parse5';
import type { registerBlockType } from '@wordpress/blocks';


// ============================================================================
// 1. System configuration (sys.config)
// ============================================================================

export interface BuildHtmlOptions {
    /** Format generated HTML output */
    beautify?: boolean;
}

export interface BuildCssOptions {
    /** Enable CSS compatibility processing */
    compatibility?: boolean;
}

export interface BuildImageOptions {
    /** Enable image optimization */
    enabled?: boolean;

    /** Image quality (1–100) */
    quality?: number;

    /** Image formats to optimize */
    formats?: ('jpeg' | 'png' | 'webp' | 'avif')[];
}

export interface SysConfig {
    build?: {
        html?: BuildHtmlOptions;
        css?: BuildCssOptions;
        images?: BuildImageOptions;
    };
}

// ============================================================================
// 2. Site
// ============================================================================

export interface SiteInfo {
    name: string;
    root: string;
    components: string[];
}

export interface SiteAuthor {
    name?: string;
    website?: string;
    email?: string;
}

export interface SitePaths {
    src: string;
    public: string;
    dist: string;
    pages: string;
    components: string;
    styles: string;
    template?: string;
}

export type SiteConfig = {
    name: string;
    version: string;
    lang: string;
    title: string;
    description?: string;
    author?: SiteAuthor;
    template?: string;
    paths?: {
        src?: string;
        public?: string;
        dist?: string;
    };
    entries?: {
        pages?: string;
        components?: string;
        styles?: string;
    };
    /**
     * Optional overrides for the exported WordPress plugin.
     * Defaults are derived from the site name ("<Site Name> Blocks").
     */
    wordpress?: {
        pluginName?: string;
        pluginSlug?: string;
        namespace?: string;

        /**
         * Optional overrides for the exported WordPress theme
         * (`export:wp-theme`). Defaults: the Site title and
         * "<prefix>-<site-name>".
         */
        themeName?: string;
        themeSlug?: string;
    };
};

export interface SiteContext {
    name: string;
    title: string;
    root: string;
    config: SiteConfig;
    paths: SitePaths;
}

/** The Site, its pages and its build configuration, as used by the dev server and the builder. */
export interface SiteContextAction {
    projectRoot: string;
    siteName: string;
    site: SiteContext;
    pages: PageDefinition[];
    packageJson: SitePackageJson;
    externals: ExternalMap;
}

export interface SitePackageJson {
    name?: string;
    version?: string;

    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;

    build?: SiteBuildConfig;
}

export interface SiteBuildConfig {
    externals?: Record<string, string>;
}

// ============================================================================
// 3. Component
// ============================================================================

export type ComponentManifest = {
    name?: string;
    version?: string;
    type?: 'component';
    description?: string;
    dependencies?: Record<string, string>;
    assets?: unknown[];
};

// ============================================================================
// 4. Page
// ============================================================================

export type PageSeo = {
    lang: string;
    title: string;
    description?: string | null;
    keywords?: string[] | null;
    author?: string | null;
    canonical?: string | null;

    // Supports fully customizable SEO extended attributes (such as twitterCard, og:image, etc.)
    [key: string]: any;
};

export type PageDefinition = {
    slug: string;
    dir: string;
    bodyClass: string;
    templatePath: string;
    clientPath: string;
    clientFile: string;
    clientRel: string;
    htmlFileName: string;
    seo: PageSeo;
};

export type PageManifest = {
    name?: string;
    version?: string;
    type?: 'page';
    output?: string;
    bodyClass?: string;
    seo?: Partial<PageSeo>;
};

export type RenderDocumentOptions = {
    seo: PageSeo;
    bodyClass?: string;
    body: string;
    extraHead?: string;
    cssHrefs?: string[];
    jsHrefs?: string[];
    viteClient?: boolean;
    beautify?: boolean;
    siteTitle?: string;
    isIndex?: boolean;
};

// ============================================================================
// 5. AI Agent index
// ============================================================================

export type IndexConfig = {
    type: 'component' | 'page';
    sourceDir: string;
    outputFile: string;
};

export type IndexEntry = {
    name: string;
    title?: string;
    description: string;
    type: string;
    output?: string;
};

export type IndexData = {
    _meta: {
        generated: boolean;
        notice: string;
    };
    [key: string]: unknown;
};

// ============================================================================
// 6. CLI
// ============================================================================

export interface DiscoveredSite {
    name: string;
    root: string;
    configPath: string;
}

/**
 * Core commands are fixed; every `export:*` command is contributed by a
 * plugin found in `plugins/` (see core/plugin-loader).
 */
export type CliCommand =
    | "dev"
    | "build"
    | "preview"
    | `export:${string}`;

export interface ParsedArgs {
    positional: string[];
    /** Every `--name` / `--name=value` seen. */
    flags: Set<string>;
    /** Values of `--name=value` flags. */
    values: Map<string, string>;
}

// ============================================================================
// 7. Build & dev server
// ============================================================================

// ---- External libraries ----------------------------------------------------

export type ExternalMap = Record<string, string>;

export interface ExternalLibConfig {
    fileName: string;
    ver: string;
}

export type ExternalLibrary = Record<string, ExternalLibConfig>;

export type ExternalGlobals = Record<string, string>;

export interface ExternalLibraryList {
    name: string;
    fileName: string;
    ver: string;
}

// ---- Vite manifest & assets ------------------------------------------------

export type ViteManifestChunk = {
    file: string;
    css?: string[];
    imports?: string[];
};

export type ViteManifest = Record<string, ViteManifestChunk>;

export interface AssetInfo {
    filePath: string;
    devUrl: string;
}

// ---- Auto-mount plugin -----------------------------------------------------

export interface AutoMountOptions {
    componentsDir?: string; // src/components
    registryEntry?: string;  // src/runtime/bridge/register.ts
    runtimeEntry?: string;
    entryFiles?: string[];
    autoMount?: boolean;
    sitesDir?: string;

}

// ---- Dependency checker (cross-Site version check) -------------------------

export interface DependencyManifest {
    name: string;
    dependencies?: Record<string, string>;
}

export interface DependencyUsage {
    source: string;
    version: string;
}

export interface DependencyMismatch {
    name: string;
    usages: DependencyUsage[];
}

export interface DependencyCheckerOptions {
    /**
     * Directory containing all sites.
     * Defaults to the parent directory of Vite root.
     */
    sitesDir?: string;

    /**
     * Component directory inside each site.
     * Defaults to src/components.
     */
    componentsDir?: string;
}

// ============================================================================
// 8. Template engine
// ============================================================================

// ---- Parse / analyze / transform -------------------------------------------

export type TemplateTarget = 'react';

export interface ParseTemplateOptions {
    source: string;
    fileName?: string;
    tsConfigFilePath?: string;
}

export interface AnalyzeTemplateOptions extends ParseTemplateOptions {}

export interface TransformTemplateOptions extends ParseTemplateOptions {
    target: TemplateTarget;
}

export interface TemplateAnalysis {
    componentName: 'Template' | null;
    declarationKind: 'variable' | 'function' | null;
    propsType: string | null;
    hasParameter: boolean;
    hasCustomProps: boolean;
    hasChildren: boolean;
    childrenType: string | null;
    jsxNamespaceDeclarations: number;
    jsxElementTypeReferences: number;
}

export interface TemplateDiagnostic {
    message: string;
    fileName?: string;
    line?: number;
    column?: number;
}

export interface TransformTemplateResult {
    success: boolean;
    code: string;
    analysis: TemplateAnalysis;
    warnings: TemplateDiagnostic[];
    errors: TemplateDiagnostic[];
}

export interface TransformResult {
    code: string;
    changed: boolean;
    replacedElementTypes: number;
}

export interface ParsedTemplate {
    project: Project;
    sourceFile: SourceFile;
}

// ---- AST helpers -----------------------------------------------------------

export type AstNode = {
    type: string;
    start: number;
    end: number;
    [key: string]: unknown;
};

export type ComponentRoot = {
    name: string;
    openingElement: AstNode;
};

export type AstRecord = Record<string, unknown> & {
    type?: string;
};

// ============================================================================
// 9. HTML formatter
// ============================================================================

// ---- Options ---------------------------------------------------------------

export interface FormatHtmlOptions {
    /** Indentation string */
    indentUnit?: string;

    /** Maximum line width */
    printWidth?: number;

    /** Attribute formatting strategy */
    attributeLayout?: 'auto' | 'single-line' | 'multiline';

    /** Preserve HTML comments */
    preserveComments?: boolean;

    /** Preserve whitespace-sensitive content */
    preserveWhitespace?: boolean;

    /** Parse as a complete document or HTML fragment */
    documentMode?: 'document' | 'fragment';
}

export interface ResolvedFormatHtmlOptions {
    indentUnit: string;
    printWidth: number;
    attributeLayout: 'auto' | 'single-line' | 'multiline';
    preserveComments: boolean;
    preserveWhitespace: boolean;
    documentMode: 'document' | 'fragment';
}

// ---- Parse5 AST ------------------------------------------------------------

// Parse5 AST node types.
export type HtmlNode = DefaultTreeAdapterMap['node'];

export type HtmlElement = DefaultTreeAdapterMap['element'];

export type HtmlDocument = DefaultTreeAdapterMap['document'];

export type HtmlFragment = DefaultTreeAdapterMap['documentFragment'];

// ---- Printer ---------------------------------------------------------------

/** Formatting context passed through the printer. */
export interface PrintContext {
    depth: number;
    options: ResolvedFormatHtmlOptions;
    namespace: string;
}

/** Output result for an individual node. */
export interface PrintResult {
    content: string;
    isInline: boolean;
}

export type PrintOptions = ResolvedFormatHtmlOptions;

export type LayoutType = 'inline' | 'block';

export interface NodeLike {
    nodeName: string;
    tagName?: string;
    namespaceURI?: string;
    attrs?: Array<{
        name: string;
        value: string;
    }>;
    childNodes?: NodeLike[];
    value?: string;
    data?: string;
}

// ============================================================================
// 10. Image optimizer
// ============================================================================

export interface ImageOptimizerOptions {
    quality: number;
    formats: readonly ('jpeg' | 'png' | 'webp' | 'avif')[];
}

export interface OptimizationStats {
    processed: number;
    skipped: number;
    originalSize: number;
    optimizedSize: number;
}

export interface ImageCacheEntry {
    hash: string;
    cacheFile: string;
    quality: number;
    format: string;
    optimizerVersion: number;
}

export interface ImageCacheManifest {
    version: number;
    images: Record<string, ImageCacheEntry>;
}



// ============================================================================
// 11. CSS compatibility
// ============================================================================

export interface RGBColor {
    r: number;
    g: number;
    b: number;
    a: number;
}

export interface ColorMixInfo {
    colorVariable: string;
    alpha: number;
}

export interface ColorMixRule {
    selector: string;
    property: string;
    scope: string;
    colorVariable: string;
    alpha: number;
}

// ============================================================================
// 12. Playground
// ============================================================================

// ---- Markdown parsing ------------------------------------------------------

export type MarkdownNode = {
    type: string;
    depth?: number;
    value?: string;
    lang?: string;
    children?: MarkdownNode[];

    // for "marked"
    // Record the position of each Markdown node within the original Markdown text, 
    // so that we can accurately extract the original content.
    position?: {
        start: {
            offset: number;
        };
        end: {
            offset: number;
        };
    };
};

export interface PlaygroundMarkdownTable {
    headers: string[];
    rows: string[][];
}

export interface PlaygroundMarkdownSection {
    markdown?: string; // for "marked"
    title: string;
    paragraphs: string[];
    lists: string[];
    tables: PlaygroundMarkdownTable[];
}

export type PlaygroundSectionKey =
    | 'overview'
    | 'examples'
    | 'apiReference'
    | 'dependencies';

// ---- Component demos -------------------------------------------------------

export interface ComponentInfo {
    componentName: string;
    overview: string;

    apiReference: PlaygroundMarkdownSection;
    dependencies: PlaygroundMarkdownSection;
}

export interface ComponentDemo {
    title: string;
    description: string;
    code: string;
}

export type ComponentRegistry = Map<string, string>;

export interface ResolvedComponent {
    name: string;
    directory: string;
}

export interface AnalyzedDemo extends ComponentDemo {
    components: ResolvedComponent[];
}

export interface AnalyzedComponent extends ComponentInfo {
    demos: AnalyzedDemo[];
}

export interface WrittenDemoEntry {
    title: string;
    fileName: string;
    filePath: string;
}

// ---- Entries & build manifest ----------------------------------------------

export type PlaygroundEntries = Record<string, string>;

export interface PlaygroundManifestEntry {
    file: string;
    name?: string;
    isEntry?: boolean;
    imports?: string[];
    dynamicImports?: string[];
    css?: string[];
    assets?: string[];
}

export type PlaygroundManifest = Record<
    string,
    PlaygroundManifestEntry
>;

// ---- Rendering & dev data --------------------------------------------------

export interface PlaygroundDocumentOptions {
    componentName: string;
    overview: string;

    demoTitle: string;
    demoDescription: string;

    previewHtml: string;

    assets: PlaygroundAssets;
    demoCode: string;

    apiReference: PlaygroundMarkdownSection;
    dependencies: PlaygroundMarkdownSection;

    viteClient?: boolean;
}

export interface PlaygroundAssets {
    js: string[];
    css: string[];
}

export interface PlaygroundIndexDemo {
    title: string;
    description: string;
    href: string;
}

export interface PlaygroundIndexComponent {
    name: string;
    slug: string;
    overview: string;
    demos: PlaygroundIndexDemo[];
}

export interface PlaygroundDemoRoute {
    componentName: string;
    overview: string;

    demoTitle: string;
    demoDescription: string;
    demoCode: string;

    apiReference: PlaygroundMarkdownSection;
    dependencies: PlaygroundMarkdownSection; 

    entryPath?: string; 
}

export interface PlaygroundDevData {
    components: PlaygroundIndexComponent[];
    demos: Map<string, PlaygroundDemoRoute>;
}

// ============================================================================
// 13. Block Editor (shared by WordPress and the HTML Editor)
// ============================================================================

// ---- Block attributes (analyzer output) ------------------------------------

export type AnalyzerWarn = (message: string) => void;

/**
 * Available groups for organizing block attributes in an editor.
 */
export type AttributeGroup =
    | 'content'
    | 'settings'
    | 'advanced'
    | 'complex';

export type BlockAttributeType =
    | 'string'
    | 'number'
    | 'boolean'
    | 'textarea'
    | 'html'
    | 'image'
    | 'video'
    | 'icon'
    | 'color'
    | 'array'
    | 'object';

/**
 * String-based attribute types that can be selected with a
 * `@control <tag>` JSDoc tag on a Template prop.
 */
export type BlockControlTag =
    | 'string'
    | 'number'
    | 'image'
    | 'video'
    | 'icon'
    | 'color'
    | 'textarea'
    | 'html'
    | 'range'
    | 'radio'
    | 'checkbox';

/**
 * Presentation variants that keep the attribute's real type
 * (number / enum / boolean) and only change the editor control.
 */
export type BlockControlVariant = 'range' | 'radio' | 'checkbox';

/**
 * A parsed `@control <tag> [key=value ...]` JSDoc tag.
 */
export interface ControlTagInfo {
    name: string;
    params: Record<string, string>;
}

export interface BlockAttributeConfig {
    type: BlockAttributeType | BlockAttributeType[];
    optional?: boolean;
    enum?: (string | number | boolean)[];
    items?: BlockAttributeConfig;
    default?: unknown;
    properties?: Record<string, BlockAttributeConfig>;
    /**
     * Set by `@control string`: always render a plain text field,
     * even when the prop name looks like an image or a color.
     */
    plain?: boolean;
    /** Editor control variant selected by a `@control` tag. */
    control?: BlockControlVariant;
    /** Editor label set with `@label`; replaces the one made from the prop name. */
    label?: string;
    /** Help text set with `@help`; shown with the control. */
    help?: string;
    /** Bounds for `@control number` / `@control range`. */
    min?: number;
    max?: number;
    step?: number;
}

export interface BlockConfig {
    name: string;
    attributes: Record<string, BlockAttributeConfig>;
}

export type AttributeValues = Record<string, unknown>;

/**
 * A JSON-safe encoding of a prop that is not an editable attribute.
 *
 * VNodes (JSX children, slides, ...) cannot be edited, but they must be
 * handed back to the Template when the Block is re-rendered. They are
 * stored as pre-rendered HTML: { "$html": "<svg>...</svg>" }.
 */
export interface BlockSlotHtml {
    $html: string;
}

export type BlockSlots = Record<string, unknown>;

// ---- Block discovery -------------------------------------------------------

/**
 * A discovered component with its analyzed Block configuration.
 */
export interface DiscoveredBlock {
    componentName: string;
    componentDir: string;
    templatePath: string;
    manifest: ComponentManifest;
    config: BlockConfig;
}

export interface DiscoverBlockOptions {
    onWarning?: (message: string) => void;
    onError?: (componentName: string, error: unknown) => void;
}

/**
 * A collected Block instance.
 */
export interface CollectedBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;
}

// ---- Editor controls (props) -----------------------------------------------

/**
 * Where a control is rendered, which decides whether it draws its own
 * title/border:
 * - panel: top level of a sidebar panel (the panel title is the heading)
 * - item:  inside an array item (the item card is the container)
 * - field: nested inside another object/array
 */
export type ControlContext = 'panel' | 'item' | 'field';

export interface ValueControlOptions {
    name: string;
    label?: string;
    hideLabel?: boolean;
    config: BlockAttributeConfig;
    value: unknown;
    onChange: (value: unknown) => void;
    context?: ControlContext;
}

export interface RenderAttributeControlOptions {
    name: string;
    config: BlockAttributeConfig;
    attributes: AttributeValues;
    setAttributes: (attributes: AttributeValues) => void;
}

export interface StringFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
}

export interface JsonControlProps {
    label: string;
    value: unknown;
    onChange: (value: unknown) => void;
}

export interface ObjectControlProps {
    label: string;
    config: BlockAttributeConfig;
    value: unknown;
    onChange: (value: Record<string, unknown>) => void;
    context: ControlContext;
}

export interface ArrayControlProps {
    label: string;
    config: BlockAttributeConfig;
    value: unknown;
    onChange: (value: unknown[]) => void;
    context: ControlContext;
}

// ============================================================================
// 14. Export: React app
// ============================================================================

export interface ComponentDependency {
    siteName: string;
    componentName: string;
    sourceDir: string;
    outputDir: string;
    site: SiteContext;
}

export interface ResolvedComponentImport {
    dependency: ComponentDependency;
    internalPath: string;
    outputPath: string;
}

export type DependencyState = 'processing' | 'completed';

export interface CollectDependenciesOptions {
    site: SiteContext;
    componentName: string;
    outputRoot: string;
}

export interface CollectDependenciesResult {
    dependencies: ComponentDependency[];
}

export interface RewriteComponentImportsOptions {
    source: string;
    fileName: string;
    importerOutputPath: string;
    site: SiteContext;
    outputRoot: string;
}

export interface ExportComponentOptions {
    dependency: ComponentDependency;
    outputRoot: string;
}

export interface DiscoveredReactPage {
    slug: string;
    route: string;
    sourceDir: string;
    sourceFile: string;
    outputDir: string;
    outputFile: string;
}

// ============================================================================
// 15. Export: WordPress plugin
// ============================================================================

export type WordPressBlockMetadata = Record<string, unknown>;

export type WordPressBlockManifest = {
    apiVersion: number;
    name: string;
    title: string;
    category: string;
    description?: string;
    editorScript: string;
    viewScript: string;
    style: string;
};

/**
 * Everything that makes an exported plugin unique to one site.
 *
 * All identifiers that WordPress requires to be ASCII / unique
 * (folder name, text domain, PHP function prefix, block namespace,
 * script handles) are derived from the site, so two sites exported
 * into the same WordPress install never collide.
 */
export interface PluginInfo {
    /** Plugin folder, main file name (without .php), text domain, category slug. */
    slug: string;

    /** Human readable plugin name, e.g. "Product Elegant Blocks". */
    title: string;

    /** Human readable site label, e.g. "Product Elegant". */
    siteLabel: string;

    /** Prefix for PHP functions, e.g. "product_elegant_blocks". */
    phpPrefix: string;

    /** Block namespace, e.g. "product-elegant" -> "product-elegant/hero". */
    blockNamespace: string;

    /** Prefix added to every block title in the inserter. */
    blockTitlePrefix: string;

    version: string;
    description: string;
    author: string;
    authorUri?: string;
}

export type EditorBlockSettings = NonNullable<
    Parameters<typeof registerBlockType>[1]
>;

export interface SanitizeResult {
    html: string;

    /** True when something was removed (scripts, inline handlers ...). */
    changed: boolean;
}

// ============================================================================
// 16. Export: HTML Editor
// ============================================================================

// ---- Command & project data (Node side) ------------------------------------

export interface ExportHtmlEdOptions {
    /**
     * Run the normal build first (default: true).
     *
     * The Editor reads the built `dist/`: the page bundles must contain the
     * runtime bridge and the Block configs must be current. The build also
     * clears `dist/`, so the Editor has to be exported after it.
     */
    build?: boolean;
}

/**
 * A Block definition available to the HTML Editor.
 */
export interface EditorBlockDefinition {
    name: string;
    title: string;
    manifest: DiscoveredBlock['manifest'];
    config: DiscoveredBlock['config'];
}

/**
 * A Block instance used on a page.
 */
export interface EditorBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;

    /**
     * Props that are not editable attributes (JSX children, slides, ...),
     * stored as pre-rendered HTML so a single Block can be re-rendered
     * in the Editor without losing them.
     */
    slots?: Record<string, unknown>;
}

/**
 * An editable page.
 */
export interface EditorPage {
    path: string;
    blocks: EditorBlockInstance[];
}

/**
 * The complete Editor project.
 */
export interface EditorProject {
    version: number;
    blocks: EditorBlockDefinition[];
    pages: EditorPage[];
}

export interface RenderEditorPagesOptions {
    projectRoot: string;
    site: SiteContext;
    pages: PageDefinition[];
    blocks: DiscoveredBlock[];

    /**
     * Called once per rendered page, after its Block IDs were injected.
     * Lets other exporters (the WordPress theme) reuse the exact same
     * render pass instead of parsing the written HTML files again.
     */
    onPageRendered?: (rendered: RenderedEditorPage) => void;
}

/**
 * The result of rendering one page for the Editor.
 */
export interface RenderedEditorPage {
    page: PageDefinition;

    /** Page body, with `data-block-id` markers and resolved asset URLs. */
    body: string;

    /** Built stylesheets / scripts of the page, relative to dist/. */
    cssHrefs: string[];
    jsHrefs: string[];

    /** Block instances rendered on this page. */
    blockInstances: Array<{
        id: string;
        name: string;
    }>;
}

export interface WriteEditorProjectOptions {
    outDir: string;
    blocks: DiscoveredBlock[];
    pages: EditorPage[];
}

// ---- Editor app (browser side) ---------------------------------------------

export type TemplateFunction = (props: any) => any;

export interface RenderBlockOptions {
    Template: TemplateFunction;
    attributes: AttributeValues;
    slots?: Record<string, unknown>;   // Store structured content data passed to a component
    config: BlockConfig;
}

export interface StoredUpload {
    /** Value to store in the attribute. */
    value: string;

    /** True when the file was written to the assets folder. */
    written: boolean;
}

export interface SaveTarget {
    write: (content: string) => Promise<void>;
}

export interface SaveFileType {
    description: string;
    mime: string;
    extension: string;
}

/** Page path -> Block ID -> edited attributes (complete sets). */
export type PageEdits = Record<string, AttributeValues>;

export type ProjectEdits = Record<string, PageEdits>;

export interface SessionBlockEdit {
    /** Block name, to detect an ID that now belongs to another Block. */
    name: string;

    /** Attributes that differ from the exported project. */
    set: AttributeValues;
}

export interface EditorSession {
    kind: 'makelier-html-ed-session';
    version: number;
    savedAt: string;
    pages: Record<string, Record<string, SessionBlockEdit>>;
}

export interface RestoreResult {
    edits: ProjectEdits;

    /** Number of Blocks restored. */
    applied: number;

    /** Number of Blocks that could not be restored. */
    skipped: number;
}

export interface BlockEditContext {
    page: EditorPage;
    blocks: EditorBlockDefinition[];

    /** Edited attributes of this page, by Block ID. */
    edits: Record<string, AttributeValues>;

    /** Resolve a Template by component slug (manifest name). */
    getTemplate: (slug: string) => TemplateFunction | undefined;
}

export interface RerenderHooks {
    /**
     * Called once for the top Block, after its new markup was rendered
     * successfully and right before the old element is removed.
     * The live preview unmounts controllers here.
     */
    beforeReplace?: (old: HTMLElement) => void;
}

export interface RerenderResult {
    /** The element that was removed. */
    old: HTMLElement;

    /** The first element of the new markup. */
    root: HTMLElement;

    /** IDs of every Block that was rendered (top Block + edited nested). */
    touched: string[];
}

export interface ScrollNavigationOptions {
    /** Return the IDs of all navigable targets, in document order. */
    getTargetIds: () => string[];

    /** Resolve a target ID to its corresponding HTML element. */
    getTargetElement: (id: string) => HTMLElement | null;

    /** Called when manual scrolling changes the active target. */
    onActiveChange: (id: string) => void;

    /** Additional offset applied when scrolling to a target. */
    getScrollOffset?: () => number;

    /** Viewport height ratio used to determine the active target. */
    threshold?: number;

    /**
     * Prepare the document before its initial coordinate capture.
     * Useful for resetting an initial URL hash or other scroll position.
     */
    prepareInitialCapture?: () => Promise<void>;
}

export interface ScrollNavigation {
    /** Scroll the preview window to the specified target ID. */
    scrollTo: (id: string) => void;

    /**
     * Recalculate cached target coordinates when the layout changes.
     * With `silent`, the active target is not re-evaluated, so no
     * `onActiveChange` is fired (used after the content was edited).
     */
    refresh: (force?: boolean, silent?: boolean) => void;

    /**
     * Tell the navigation which target is active without notifying
     * `onActiveChange` (the selection was made by something else, such
     * as a click inside the preview).
     */
    setActive: (id: string | null) => void;

    /** Remove event listeners and cancel pending tasks. */
    destroy: () => void;
}


// ============================================================================
// 17. Export: WordPress theme
// ============================================================================

/**
 * Everything that makes an exported theme unique to one Site.
 *
 * Folder, text domain, PHP function prefix, constants and class names are
 * all derived from the Site, so two exported themes never collide.
 */
export interface ThemeInfo {
    /** Theme folder, text domain and block-pattern namespace. */
    slug: string;

    /** Human readable theme name. */
    title: string;

    /** Prefix for PHP functions, e.g. "mkl_product_elegant". */
    phpPrefix: string;

    /** Prefix for PHP constants, e.g. "MKL_PRODUCT_ELEGANT". */
    constPrefix: string;

    /** Prefix for PHP classes, e.g. "Mkl_Product_Elegant". */
    classPrefix: string;

    version: string;
    description: string;
    author: string;
    authorUri?: string;

    requiresWp: string;
    requiresPhp: string;
    testedUpTo: string;
}

export interface ExportWpThemeOptions {
    /**
     * Run the normal build first (default: true).
     * The theme is made from the built `dist/`, like the HTML Editor.
     */
    build?: boolean;
}

/**
 * Editor control used for one attribute in the Customizer.
 * Decided once at export time, with the same rules as the HTML Editor.
 */
export type ThemeUiKind =
    | 'text'
    | 'textarea'
    | 'html'
    | 'number'
    | 'range'
    | 'checkbox'
    | 'select'
    | 'radio'
    | 'color'
    | 'image'
    | 'video'
    | 'icon'
    | 'object'
    | 'array';

/** A meta tag of a page, taken from its SEO configuration. */
export interface ThemePageMeta {
    attr: 'name' | 'property';
    key: string;
    content: string;
}

/** What the theme needs to know about one page (written to inc/pages.php). */
export interface ThemePage {
    slug: string;

    /** Slug of the WordPress page (differs from `slug` for "page-<slug>" folders). */
    wpSlug: string;

    /** Template file of the page, relative to the theme ("templates/page-about.html"). */
    template: string;
    title: string;
    file: string;
    front: boolean;
    bodyClass: string;
    css: string[];
    js: string[];
    meta: ThemePageMeta[];
}


/**
 * How one `pages/<name>/` folder becomes part of the theme.
 *
 *   customizer  The page is a normal WordPress page (as before): its HTML is
 *               kept in data/pages/, edited in the Customizer, and a template
 *               "page-<slug>" shows it.
 *   template    The page IS a WordPress template or template part. Its HTML is
 *               compiled by the Semantic HTML engine (data-slot -> blocks).
 */
export interface PagePlan {
    name: string;
    mode: 'customizer' | 'template';
    route: RouteMatch;

    /** Slug of the WordPress page (customizer mode). */
    wpSlug: string;

    /** The folder matched a key of the route table (map file or default). */
    matched: boolean;
}


export interface ThemePageSource {
    page: PageDefinition;

    /** Route and slug of the page (see page-plan.ts). */
    plan: PagePlan;

    /** Localized page body (URL tokens, `data-block-id` markers). */
    body: string;

    cssHrefs: string[];
    jsHrefs: string[];
}

/** A page that became a WordPress template or template part. */
export interface ThemeTemplateSource {
    /** The `pages/` folder it comes from. */
    page: PageDefinition;
    route: RouteMatch;

    /** Template markup (block comments + HTML). */
    markup: string;

    cssHrefs: string[];
    jsHrefs: string[];

    /** Posts per page of the main query, when the page sets one. */
    mainQueryPerPage?: number;
}

export interface ThemeProject {
    /** Same shape as the HTML Editor's project.json. */
    project: EditorProject;

    /** Pages edited in the Customizer (the old flow). */
    pages: ThemePageSource[];

    /** Pages compiled to templates / parts by the Semantic HTML engine. */
    templates: ThemeTemplateSource[];

    /** Changes whenever the exported pages or Blocks change. */
    hash: string;
}



// ============================================================================
// 18. Semantic HTML
// ============================================================================

export interface ParsedSlot {
    name: string;
    args: Record<string, string | true>;
}

// ---- Routes ----

export interface RouteEntry {
    /** Output file, relative to the theme: "templates/page-{slug}.html". */
    template: string;

    /** The page is the static front page (WordPress: front-page). */
    front?: boolean;
}

/** `pages/` folder name pattern → route. Keys may end in `-{slug}`. */
export type RouteTable = Record<string, RouteEntry>;

export interface RouteMatch {
    /** The key of the table that matched, e.g. "page-{slug}". */
    key: string;

    /** The `{slug}` part of the page name ("" for fixed keys). */
    slug: string;

    /** Resolved output file, e.g. "templates/page-home.html". */
    template: string;

    /**
     * From the first folder of `template`: templates/ → "template",
     * parts/ → "part", sections/ → "section", snippets/ → "snippet",
     * layout/ → "layout".
     */
    kind: 'template' | 'part' | 'section' | 'snippet' | 'layout';

    /** Template / part name without folder and extension. */
    name: string;

    front: boolean;
}

// ---- Slots -----

export type ArgType = 'string' | 'number' | 'boolean';

export interface ArgSpec {
    type: ArgType;

    /** Allowed values (string args). */
    values?: string[];

    /** Allowed shape (string args), e.g. "^grid-\\d+$". */
    pattern?: string;

    /**
     * The argument is part of the shared vocabulary but this target cannot
     * honour it. It is accepted, and a yellow warning says why.
     */
    unsupported?: string;
}

export interface SlotSpec {
    args?: Record<string, ArgSpec>;

    /** Only valid inside these scopes (default: everywhere). */
    scopes?: string[];

    /** A loop (`posts`): its pagination can live outside of it. */
    loop?: boolean;

    /** A pagination: it belongs to a loop. */
    bindsToLoop?: boolean;
}

export type SlotArgs = Record<string, string | true>;

export interface SlotContext {
    slot: ParsedSlot;
    el: HtmlElement;
    tag: string;

    /** `post`, `comment`, `page`, ... Decides what `author` or `date` mean. */
    scope: string;

    route: RouteMatch;
    source: string;

    /** Typed argument access. Unknown arguments were already rejected. */
    str(name: string, fallback?: string): string | undefined;
    num(name: string, fallback?: number): number | undefined;
    bool(name: string, fallback?: boolean): boolean;
    has(name: string): boolean;

    classes: string[];
    id: string | undefined;
    attr(name: string): string | undefined;

    /** Name of the slot attribute in use ("data-slot" unless overridden). */
    slotAttribute: string;

    /**
     * The attributes of the element as written (` class="a" id="b"`, with a
     * leading space), without the slot attribute and editor markers. For
     * targets whose output is plain markup (Liquid): the slot keeps its tag.
     */
    attributes(options?: { omit?: string[] }): string;

    /** Compile the children of this element (static parts and nested slots). */
    children(scope?: string): string;

    /** Compile the children of another element. */
    childrenOf(el: HtmlElement, scope?: string): string;

    /** Compile one element on its own (slot, structural or static). */
    compileElement(el: HtmlElement, scope?: string): string;

    /** Static text directly inside the element (no nested element text). */
    ownText(): string;

    /** Descendant elements that carry the slot `name`. */
    find(name: string): HtmlElement[];

    /** First descendant with slot `name`, else the first with one of `fallbackTags`. */
    findItem(name: string, fallbackTags: string[]): HtmlElement | null;

    /** Replace `el` by `markup()` wherever it is compiled below this slot. */
    override(el: HtmlElement, markup: () => string): void;

    /** Skip an element (a repeated item, a hoisted form). */
    consume(el: HtmlElement): void;

    /** Position of this loop among the loops of the page (unique query ids). */
    loopIndex: number;

    /** The loop's pagination lives outside of it, and a wrapper encloses both. */
    wrappedByLoop: boolean;

    /** This element sits inside a `permalink` that makes it a link. */
    linked: boolean;

    /** Make a child element a link (`permalink` around a title / image). */
    link(el: HtmlElement): void;

    /** Standalone `pagination` slots bound to this loop. */
    paginations: HtmlElement[];

    /** For a pagination: the slot name of the loop it belongs to. */
    loopName: string | null;

    /** Slot names seen in the page (e.g. "pagination" bound elsewhere). */
    usedSlots: Set<string>;

    /** Pass a fact to the exporter (e.g. posts per page of the main query). */
    report(key: string, value: unknown): void;

    warn(message: string): void;
    fail(message: string): never;
}

export type SlotFn = (ctx: SlotContext) => string;

export interface SlotDefinition {
    spec: SlotSpec;
    run: SlotFn;
}

// ---- Target ----

/**
 * One export target (WordPress, Shopify, ...). The engine knows nothing about
 * blocks or Liquid: everything target specific is in here.
 */
export interface SlotTarget {
    id: string;

    /** Name of the `data-slot` attribute. */
    slotAttribute: string;

    /** Name of the map file in the Site root, e.g. "wp-theme-map.config.json". */
    mapFile: string;

    /** The default route table (the target's `routes.json`). */
    routes: RouteTable;

    /** Slot name → function. A missing name is a compile error. */
    slots: Record<string, SlotDefinition>;

    /** Static markup, as it is written in the template. */
    wrapStatic(html: string): string;

    /**
     * An element that holds slots but is no slot itself. It keeps its tag and
     * classes, and the compiled children go inside.
     */
    structural(el: HtmlElement, inner: string, ctx: StructuralContext): string;

    /**
     * Names of the shared parts wrapped around templates, in order. A target
     * whose header and footer live elsewhere (Shopify: section groups in the
     * layout) leaves it out.
     */
    autoParts?: { before: string; after: string };

    /** Wrap a range of siblings in the loop's context (WordPress: wp:query). */
    wrapLoop(loop: SlotContext, inner: string): string;

    /** Reference to a part: `<!-- wp:template-part ... /-->`. */
    partReference(name: string, route: RouteMatch): string;
}

export interface StructuralContext {
    classes: string[];
    id: string | undefined;
    warn(message: string): void;
}

export interface CompileOptions {
    target: SlotTarget;
    route: RouteMatch;

    /** For messages: the page the HTML comes from. */
    source: string;

    /** Wrap templates in the shared header and footer parts (default true). */
    autoParts?: boolean;

    onWarning?: (message: string) => void;

    /** Override the slot attribute (map file `$slotAttribute`). */
    slotAttribute?: string;
}

export interface CompileResult {
    markup: string;

    /** Slot names used, for reports and tests. */
    slots: string[];

    /** Facts the slots reported with `ctx.report()`. */
    reports: Record<string, unknown>;
}




// ============================================================================
// 19. Documentation Generator
// ============================================================================

export interface DocNavigationItem {
    id: string;
    title: string;
    children?: DocNavigationItem[];
}

export interface DocSection {
    id: string;
    title: string;
    content: DocContentBlock[] | '$content';
}

export interface DocAssetResult {
    bootstrapVersion: string;
    highlightVersion: string;
}

/**
 * Generic page data used by dynamically generated documentation sections.
 *
 * WordPress documentation uses `attributes`.
 * HTML Editor documentation uses `html`.
 */
export interface DocDynamicAttribute {
    name: string;
    label: string;
    help?: string;
    ui?: string;
    defaultValue?: unknown;
    options?: unknown[];
    properties?: DocDynamicAttribute[];
    items?: DocDynamicAttribute;
}

export interface DocDynamicComponent {
    id: string;
    title: string;
    description?: string;

    /** Pre-rendered HTML source for HTML Editor documentation. */
    html?: string;
}

export interface DocDynamicPage {
    id: string;
    title: string;
    components: DocDynamicComponent[];
}

/**
 * Legacy WordPress documentation types.
 *
 * Keep these aliases during migration so existing WP documentation
 * code can continue using its current data structures.
 */
export interface DocCustomizerAttribute extends DocDynamicAttribute {}

export interface DocCustomizerComponent extends DocDynamicComponent {
    attributes: DocCustomizerAttribute[];
}

export interface DocCustomizerPage extends DocDynamicPage {
    components: DocCustomizerComponent[];
}

export interface DocContext {
    site: {
        title: string;
        description: string;
        version?: string;
        author?: {
            name?: string;
            website?: string;
            email?: string;
        };
    };

    /**
     * Generic documentation metadata.
     * Used by HTML Editor and other non-WordPress documentation targets.
     */
    document?: {
        title: string;
        version?: string;
    };

    /**
     * WordPress theme metadata.
     * Kept optional so the shared generator can also render HTML documentation.
     */
    theme?: {
        title: string;
        version: string;
        requiresWp: string;
        requiresPhp: string;
        testedUpTo: string;
    };

    /** Generic dynamic pages used by the shared renderer and navigation. */
    dynamicPages?: DocDynamicPage[];

    /**
     * @deprecated Use `dynamicPages` instead.
     * Retained temporarily for the existing WordPress generator.
     */
    customizerPages?: DocCustomizerPage[];
    
}

export interface DocContentBlock {
    type: string;
    [key: string]: unknown;
}

export interface DocConfig {
    title: string;
    sections: DocSection[];
}

export interface GenerateDocumentationOptions {
    outputDir: string;
    projectRoot: string;
    configPath: string;
    context: DocContext;
}

export interface GenerateWordPressDocumentationOptions {
    projectRoot: string;
    site: SiteContext;
    info: ThemeInfo;
    themeDir: string;
    project: ThemeProject;
}


export interface GenerateShopifyDocumentationOptions {
    projectRoot: string;
    site: SiteContext;
    info: { title: string; version: string };
    themeDir: string;
    pages: import('../doc/shopify/pages.ts').ShopifyDocPage[];
}


export interface GenerateHtmlEditorDocumentationOptions {
    projectRoot: string;
    site: SiteContext;
    project: EditorProject;
    pages: PageDefinition[];
}

