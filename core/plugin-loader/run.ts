import { pathToFileURL } from 'node:url';

import type { PluginRunContext, RegisteredCommand } from './types.ts';

/**
 * Import the plugin's CLI module on demand and call its `run()`.
 * Nothing of a plugin is loaded until one of its commands is invoked.
 */
export async function runPluginCommand(
    command: RegisteredCommand,
    context: PluginRunContext,
): Promise<void> {
    const mod = await import(pathToFileURL(command.cliEntry).href);

    if (typeof mod.run !== 'function') {
        throw new Error(
            `Plugin "${command.pluginId}": ${command.cliEntry} must export a run(context) function.`,
        );
    }

    await mod.run(context);
}
