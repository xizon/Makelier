/**
 * Parse the value of a `data-slot` attribute.
 *
 *   "posts per:6 page:load-more layout:grid-3"
 *   → { name: "posts", args: { per: "6", page: "load-more", layout: "grid-3" } }
 *
 * - `key:value` is an argument, a bare word is a flag (`true`).
 * - Values can be quoted to contain spaces: `more:"Read more"`.
 * - Only the first `:` splits, so `ratio:16/9` and `format:H:i` work.
 */

import type {
    ParsedSlot
} from '../../utils/types.ts';

export function parseSlot(value: string): ParsedSlot {
    const tokens = tokenize(value.trim());
    const [name = '', ...rest] = tokens;
    const args: Record<string, string | true> = {};

    for (const token of rest) {
        const index = token.indexOf(':');

        if (index < 0) {
            args[token] = true;
            continue;
        }

        args[token.slice(0, index)] = stripQuotes(token.slice(index + 1));
    }

    return { name, args };
}

/** Split on whitespace, but not inside quotes. */
function tokenize(text: string): string[] {
    const tokens: string[] = [];
    let current = '';
    let quote: string | null = null;

    for (const char of text) {
        if (quote) {
            current += char;

            if (char === quote) {
                quote = null;
            }
        } else if (char === '"' || char === '\'') {
            quote = char;
            current += char;
        } else if (/\s/.test(char)) {
            if (current) {
                tokens.push(current);
                current = '';
            }
        } else {
            current += char;
        }
    }

    if (current) {
        tokens.push(current);
    }

    return tokens;
}

function stripQuotes(value: string): string {
    const first = value[0];

    return (first === '"' || first === '\'') && value.endsWith(first) && value.length > 1
        ? value.slice(1, -1)
        : value;
}
