import { describe, expect, it } from 'vitest';

import { parseArgs } from '../../core/cli/parse-args.ts';

describe('parseArgs', () => {
    it('separates positional arguments from flags', () => {
        const { positional, flags } = parseArgs(['my-site', '--no-build']);

        expect(positional).toEqual(['my-site']);
        expect([...flags]).toEqual(['no-build']);
    });

    it('accepts flags before the site name', () => {
        const { positional, flags } = parseArgs(['--no-build', 'my-site']);

        expect(positional).toEqual(['my-site']);
        expect(flags.has('no-build')).toBe(true);
    });

    it('returns nothing for no arguments', () => {
        const { positional, flags } = parseArgs([]);

        expect(positional).toEqual([]);
        expect(flags.size).toBe(0);
    });

    it('treats a lone "--" as positional', () => {
        expect(parseArgs(['--']).positional).toEqual(['--']);
    });
});
