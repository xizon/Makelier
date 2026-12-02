/**
 * Split CLI arguments into positional arguments and `--flags`.
 *
 *   export:html-ed my-site --no-build
 *   => { positional: ['my-site'], flags: Set { 'no-build' } }
 */
import { ParsedArgs } from '../utils/types.ts';

export function parseArgs(args: string[]): ParsedArgs {
    const positional: string[] = [];
    const flags = new Set<string>();

    for (const arg of args) {
        if (arg.startsWith('--') && arg.length > 2) {
            flags.add(arg.slice(2));
        } else {
            positional.push(arg);
        }
    }

    return { positional, flags };
}
