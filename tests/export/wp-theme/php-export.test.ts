import { describe, expect, it } from 'vitest';

import { phpString, phpValue } from '../../../core/export/wp-theme/php-export.ts';

describe('phpString', () => {
    it('escapes backslashes and single quotes', () => {
        expect(phpString("it's a \\ test")).toBe("'it\\'s a \\\\ test'");
    });

    it('keeps $ and double quotes as they are (single-quoted PHP)', () => {
        expect(phpString('$a "b" {$c}')).toBe(`'$a "b" {$c}'`);
    });
});

describe('phpValue', () => {
    it('writes scalars', () => {
        expect(phpValue(null)).toBe('null');
        expect(phpValue(true)).toBe('true');
        expect(phpValue(false)).toBe('false');
        expect(phpValue(3.5)).toBe('3.5');
        expect(phpValue('x')).toBe("'x'");
    });

    it('writes empty arrays and objects as array()', () => {
        expect(phpValue([])).toBe('array()');
        expect(phpValue({})).toBe('array()');
    });

    it('writes nested structures with tab indentation', () => {
        expect(phpValue({ a: [1, 'b'], c: { d: false } })).toBe(
            "array(\n\t'a' => array(\n\t\t1,\n\t\t'b',\n\t),\n\t'c' => array(\n\t\t'd' => false,\n\t),\n)",
        );
    });
});