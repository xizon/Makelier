/**
 * Write a JSON-like value as a PHP array literal.
 * Used for the generated `inc/pages.php`.
 */
export function phpString(value: string): string {
    return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

export function phpValue(value: unknown, depth = 0): string {
    const pad = '\t'.repeat(depth + 1);
    const end = '\t'.repeat(depth);

    if (value === null || value === undefined) {
        return 'null';
    }

    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }

    if (typeof value === 'number') {
        return String(value);
    }

    if (typeof value === 'string') {
        return phpString(value);
    }

    if (Array.isArray(value)) {
        if (value.length === 0) {
            return 'array()';
        }

        return `array(\n${value
            .map((item) => `${pad}${phpValue(item, depth + 1)},`)
            .join('\n')}\n${end})`;
    }

    const entries = Object.entries(value as Record<string, unknown>);

    if (entries.length === 0) {
        return 'array()';
    }

    return `array(\n${entries
        .map(([key, item]) => `${pad}${phpString(key)} => ${phpValue(item, depth + 1)},`)
        .join('\n')}\n${end})`;
}
