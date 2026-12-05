/**
 * Tiny version helper for plugin `compat` checks.
 *
 * Makelier's own version may contain leading zeros ("1.3.05"), which strict
 * semver rejects, so the parser here is deliberately lenient:
 * "1.3.05" === 1.3.5. Pre-release / build suffixes ("-alpha") are ignored.
 *
 * Supported range syntax: ">=1.3.5", ">1.0.0", "<=2.0.0", "<2.0.0", "=1.3.5",
 * "1.3.5", "^1.3.5", "~1.3.5". Comparators separated by spaces are AND-ed,
 * groups separated by "||" are OR-ed.
 */
export type Version = [number, number, number];

const VERSION_RE = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+][0-9A-Za-z.+-]*)?\s*$/;

export function parseVersion(input: string): Version | null {
    const m = VERSION_RE.exec(input);
    if (!m) return null;
    return [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)];
}

export function compareVersions(a: Version, b: Version): number {
    for (let i = 0; i < 3; i++) {
        if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    }
    return 0;
}

type Comparator = { op: '>=' | '>' | '<=' | '<' | '='; version: Version };

function parseComparator(token: string): Comparator[] | null {
    const m = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/.exec(token);
    if (!m) return null;
    const version = parseVersion(m[2]);
    if (!version) return null;
    const [maj, min, pat] = version;

    switch (m[1]) {
        case '^': {
            const upper: Version = maj > 0
                ? [maj + 1, 0, 0]
                : min > 0 ? [0, min + 1, 0] : [0, 0, pat + 1];
            return [{ op: '>=', version }, { op: '<', version: upper }];
        }
        case '~':
            return [{ op: '>=', version }, { op: '<', version: [maj, min + 1, 0] }];
        case '>=': case '>': case '<=': case '<':
            return [{ op: m[1], version }];
        default:
            return [{ op: '=', version }];
    }
}

function parseRange(range: string): Comparator[][] | null {
    const groups: Comparator[][] = [];
    for (const part of range.split('||')) {
        const tokens = part.trim()
            // ">= 1.3.5" => ">=1.3.5"
            .replace(/(>=|<=|>|<|=|\^|~)\s+/g, '$1')
            .split(/\s+/)
            .filter(Boolean);
        if (tokens.length === 0) return null;

        const group: Comparator[] = [];
        for (const token of tokens) {
            const parsed = parseComparator(token);
            if (!parsed) return null;
            group.push(...parsed);
        }
        groups.push(group);
    }
    return groups;
}

export function isValidRange(range: unknown): range is string {
    return typeof range === 'string' && parseRange(range) !== null;
}

export function satisfiesRange(version: string, range: string): boolean {
    const v = parseVersion(version);
    const groups = parseRange(range);
    if (!v || !groups) return false;

    return groups.some((group) => group.every(({ op, version: target }) => {
        const c = compareVersions(v, target);
        switch (op) {
            case '>=': return c >= 0;
            case '>': return c > 0;
            case '<=': return c <= 0;
            case '<': return c < 0;
            default: return c === 0;
        }
    }));
}
