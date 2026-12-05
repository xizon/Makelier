/**
 * Split CLI arguments into positional arguments and `--flags`.
 *
 *   export:html-ed my-site --no-build
 *   => { positional: ['my-site'], flags: Set { 'no-build' }, values: Map {} }
 *
 *   export:foo my-site --out=dist-foo
 *   => flags: Set { 'out' }, values: Map { 'out' => 'dist-foo' }
 */
import { ParsedArgs } from '../utils/types.ts';

export function parseArgs(args: string[]): ParsedArgs {
    const positional: string[] = [];
    const flags = new Set<string>();
    const values = new Map<string, string>();

    for (const arg of args) {
        if (arg.startsWith('--') && arg.length > 2) {
            const body = arg.slice(2);
            const eq = body.indexOf('=');

            if (eq > 0) {
                const name = body.slice(0, eq);
                flags.add(name);
                values.set(name, body.slice(eq + 1));
            } else {
                flags.add(body);
            }
        } else {
            positional.push(arg);
        }
    }

    return { positional, flags, values };
}
