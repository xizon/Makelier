# Changelog


#### = 1.5.15 (December 15, 2026) =

* fix: Fixed issues with test paths and character replacement during document export.
* feat: Export document optimization.
* feat: export function upgrade.
* core: Other auxiliary functions are modified.
* core: Enhanced the agent's slot-preparation capability.


#### = 1.4.16-alpha (December 11, 2026) =

* shopify-theme: new exporter, `npm run mkl -- export:shopify-theme [site] [--no-build]`. Output goes to `sites/<site>/dist-shopify-theme/<slug>/`
* core: the Semantic HTML engine has a second target.


#### = 1.4.15-alpha (December 8, 2026) =

* core: Semantic HTML engine. Server-rendered HTML with `data-slot` is compiled to the templates and parts of an export target. 
* chore: change cache directory
* feat: Implement build-time caching for image optimization
* feat: improve documentation rendering


#### = 1.3.5-alpha (December 5, 2026) =

*  core: One generic CLI entry, `npm run mkl -- <command> [site]`. The per-plugin `export:*` scripts in `package.json` are removed; plugin commands never need a `package.json` change. List them with `npm run mkl -- help`.
*  wp-blocks: `export:wp-blocks` now writes to `dist-wp-blocks` (was `dist-wp`).
*  wp-theme: creates the Posts page ("Blog") on activation; adds `load_theme_textdomain()`, `Domain Path` and a generated `languages/<slug>.pot` (no language bundled); `data/pages/*.html` is formatted with Makelier's HTML formatter.
*  docs: Contributing now covers only Site PRs and links to the plugin guide.
*  core: Exporter plugin system. Every `export:*` command now lives in the project-root `plugins/` folder and is registered automatically from its `makelier.plugin.json`; the CLI no longer hard-codes any export command.
*  core: WordPress block theme export. New command `npm run mkl -- export:wp-theme [site] [--no-build]`. Output goes to `sites/<site>/dist-wp-theme/<slug>/`.
*  core: HTML Editor: mini HTML editor (new)
*  core: Customizer: TinyMCE for `html` props.
*  tweak:  Refactors and small edits to existing files.
*  core: type checks on the new TypeScript; the preview script and the html-ed app bundle with Vite; every generated PHP file passes `php -l`; a mock-WordPress script exercised control registration, sanitizing, page rendering and the preview data.


#### = 1.2.11-alpha (December 2, 2026) =

* fix: resolve imported types when analyzing block attributes.
* core: Improvements html editor
    1. **Prevented shared references to default values**  
    Previously, `createDefaultAttributeValue` returned `config.default` directly, allowing modifications to the returned value to inadvertently mutate the original `Block` configuration. It now uses `structuredClone` to return an independent copy.
    2. **Preserved default values in wrapped expressions**  
    Default values in expressions using `as const`, `satisfies`, and non-null assertions (`!`) were previously treated as unsupported and discarded. The parser now unwraps these TypeScript expression wrappers to correctly extract the underlying default values.
    3. **Prevented JSX from being stored as editable attributes**  
    Unrendered JSX VNodes could pass `JSON.stringify` checks and end up as invalid editable attribute values. The system now detects JSX content and routes it to `slots` instead.
    4. **Improved selection stability**
    - Replaced the fixed 800ms scroll-lock timer, which could expire before smooth scrolling completed on long pages.
    - Refined the active-block selection logic to prevent nested child blocks from consistently taking precedence over their parent containers.
    - Fixed `scrollTo` so that the clicked element's ID is correctly registered as the currently selected item.

* new: Added support for saving and restoring editing sessions.
* new: **Automatic builds before HTML editor export**: `export:html-ed` now runs `runBuild` for each site before exporting by default. To skip the build step, use: `npm run export:html-ed -- --no-build`



#### = 1.2.05-alpha (November 30, 2026) =

* core: Enhance block control type conversion via extended JSDoc fields.
* core: Use the unique JSDoc attribute `@control` to mark special editor types, and remove the old types.
* new: Standalone HTML Editor Parser.
* fix: Resolving the issue of partial-refresh previews in HTML page editors.
* fix: Fixed an issue with the default value parsing for props.


#### = 1.2.02-alpha (November 29, 2026) =

* core: Enhance WordPress Editor Styles.
* core: Enhance command precision for Agent.
* feat: support image controls in WordPress block generation.
    - Add `@control image` JSDoc annotation for image props
    - Map image attributes to WordPress MediaUpload
    - Support image selection, replacement, and removal


#### = 1.1.92-alpha (November 27, 2026) =

* core: Tailwind CSS adaptation for the WordPress editor, compatible with older browsers.
* core: Force the exclusion of third-party libraries from the generated WordPress editor view.


#### = 1.1.90-alpha (November 25, 2026) =

* core: Supports automatic generation of scripts for the native WordPress Gutenberg editor.
* core: Changing a React component export to an export of the entire application
* feat: convert Makelier attributes to WordPress schema。
* fix: inject component attributes in WordPress editor builds
* fix: explicitly define Tailwind CSS source paths.
* core: optimize shared styles for Gutenberg blocks


#### = 1.1.60-alpha (November 18, 2026) =

* core: Added a system feature configuration file, `makelier.config.ts` (disabled by default), to support specialized build-time functionality.
* core: Page renderer process optimization.
* fix: (core) Fixing Rendered SEO Titles.
* fix: (core) Fixed an issue where testing could not be performed when the component folder did not exist.
* fix: (core) Added a CSS compatibility fallback for Tailwind CSS v4 color-mix() utilities to ensure opacity-based colors render correctly in older browsers, including Safari 16.0.
* fix: (core) improve React component export compatibility
   - Integrate Template Engine into React component export.
   - Transform JSX.Element references to React-compatible ReactNode types.
   - Preserve Template Props and handle templates without parameters.
   - Rewrite site component aliases to relative import paths.
   - Support both @/components/ and @/site/<site>/components/ aliases.
   - Ensure inline CSS custom properties use React-compatible style objects.
   - Improve Next.js and TypeScript compatibility.
* feat: (core) add cross-site component dependency export
   - Add recursive dependency collection and deduplication
   - Support cross-site component resolution and import rewriting
   - Transform TSX files and process JSX imports
   - Generate React entry points automatically
   - Copy component assets and manifests
   - Add comprehensive unit tests and verify end-to-end export
* feat: (core) add React export support with JSX type normalization
   - Add React export transformation for site templates.
   - Normalize native JSX attributes for React compatibility.
   - Convert HTML class attributes to className and label for to htmlFor.
   - Preserve class attributes on React components and Web Components.
   - Detect and convert site children type aliases to ReactNode.
   - Preserve standalone JSX.Element type aliases.
   - Automatically add ReactNode type imports when needed.
   - Support recursive Props type reference resolution.
   - Add transformer and React export tests.

   

#### = 1.1.53-alpha (November 6, 2026) =

* fix: (core) The component allows online preview of Tailwind styles for the current site.
* refactor: (core) Resolve HTML formatting issues during the build process.
* tweak: Remove unnecessary injected functions.
* chore: Optimize demos.


#### = 1.1.31-alpha (November 5, 2026) =

* fix: (core) TSX parsing errors caused by ASCII byte offsets in template files. Significantly enhance the fault tolerance of custom templates.
* new: Added two new immersive, scrolling story templates.


#### = 1.1.25-alpha (November 3, 2026) =

* tweak: Renaming the default site in the `sites/` directory. e.g. `product-elegant`, `portfolio-modern` and `studio-immersive`. 
  > Template Naming Convention: `{category}-{style}`
  
* tweak: Separate the existing sites into formal website templates.
* fix: Fixed a bug in the navigation component.
* core: Enhanced the test cases for the playground.
* core: Agent solution package.


#### = 1.0.1-alpha (October 20, 2026) =

* chore: Example pages and component optimization.
* core: Fixed a parsing bug in the component live preview.



#### = 1.0.0-alpha (October 17, 2026) =

* First release.
