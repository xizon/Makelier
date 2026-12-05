import type { DiscoveredSite } from '../utils/types.ts';

/**
 * Plugin manifest: `plugins/<dir>/makelier.plugin.json`.
 *
 * Only one plugin kind exists today: "exporter".
 */
export interface PluginOptionSpec {
    /** e.g. "--no-build" or "--out=<dir>" (value options use `--name=value`). */
    flags: string;
    description?: string;
}

export interface PluginCommandSpec {
    /** Must start with "export:", e.g. "export:wp-theme". */
    name: string;
    summary?: string;
    options?: PluginOptionSpec[];
    /** Whether `npm run <command> -- all` is accepted. Default: false. */
    allowAll?: boolean;
}

export interface PluginManifest {
    $schema?: string;
    id: string;
    name?: string;
    version?: string;
    kind: 'exporter';
    description?: string;
    /** Public API of the plugin (informational, not loaded by the CLI). */
    entry?: string;
    cli: {
        /** Module that exports `run(ctx: PluginRunContext)`. */
        entry: string;
        commands: PluginCommandSpec[];
    };
    compat: {
        /** Version range of Makelier this plugin works with, e.g. ">=1.3.5". */
        makelier: string;
    };
    /** Ids of other plugins that must be installed (and valid). */
    requires?: string[];
}

/** What the CLI hands to a plugin's `run()`. */
export interface PluginRunContext {
    command: string;
    sites: DiscoveredSite[];
    /** Boolean flags, e.g. `--no-build` => "no-build". */
    flags: Set<string>;
    /** Value flags written as `--name=value`. */
    values: Map<string, string>;
    projectRoot: string;
    /** Run the normal Site build (same as `npm run build`). */
    runBuild: (sites: DiscoveredSite[]) => Promise<void>;
}

export interface LoadedPlugin {
    dir: string;
    manifestPath: string;
    manifest: PluginManifest;
}

export interface RegisteredCommand extends PluginCommandSpec {
    pluginId: string;
    /** Absolute path of the module exporting `run()`. */
    cliEntry: string;
    /** Flag names accepted by this command (without leading `--`). */
    allowedFlags: Set<string>;
}

export interface PluginDiagnostic {
    /** Directory name under plugins/. */
    plugin: string;
    message: string;
}

export interface PluginRegistry {
    plugins: LoadedPlugin[];
    commands: Map<string, RegisteredCommand>;
    /** Plugins that were found but skipped, with the reason. */
    skipped: PluginDiagnostic[];
}
