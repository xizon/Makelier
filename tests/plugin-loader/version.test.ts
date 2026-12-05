import { describe, expect, it } from 'vitest';

import {
    isValidRange,
    parseVersion,
    satisfiesRange,
} from '../../core/plugin-loader/version.ts';

describe('parseVersion', () => {
    it('accepts leading zeros like 1.3.05', () => {
        expect(parseVersion('1.3.05')).toEqual([1, 3, 5]);
    });

    it('ignores pre-release and build suffixes', () => {
        expect(parseVersion('1.3.5-alpha')).toEqual([1, 3, 5]);
        expect(parseVersion('v2.0.1+build.7')).toEqual([2, 0, 1]);
    });

    it('rejects garbage', () => {
        expect(parseVersion('abc')).toBeNull();
        expect(parseVersion('')).toBeNull();
    });
});

describe('satisfiesRange', () => {
    it('handles >=', () => {
        expect(satisfiesRange('1.3.5', '>=1.3.5')).toBe(true);
        expect(satisfiesRange('1.3.5', '>=1.3.05')).toBe(true);
        expect(satisfiesRange('1.3.4', '>=1.3.5')).toBe(false);
        expect(satisfiesRange('1.10.0', '>=1.3.5')).toBe(true);
    });

    it('handles AND ranges and OR groups', () => {
        expect(satisfiesRange('1.5.0', '>=1.3.0 <2.0.0')).toBe(true);
        expect(satisfiesRange('2.0.0', '>=1.3.0 <2.0.0')).toBe(false);
        expect(satisfiesRange('3.0.0', '>=1.3.0 <2.0.0 || >=3.0.0')).toBe(true);
    });

    it('handles ^ and ~', () => {
        expect(satisfiesRange('1.9.0', '^1.3.5')).toBe(true);
        expect(satisfiesRange('2.0.0', '^1.3.5')).toBe(false);
        expect(satisfiesRange('1.3.9', '~1.3.5')).toBe(true);
        expect(satisfiesRange('1.4.0', '~1.3.5')).toBe(false);
    });

    it('treats invalid input as not satisfied', () => {
        expect(satisfiesRange('1.0.0', 'nonsense')).toBe(false);
        expect(isValidRange('>=1.3.5')).toBe(true);
        expect(isValidRange('>=')).toBe(false);
    });
});
