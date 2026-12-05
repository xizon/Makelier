import { describe, expect, it } from 'vitest';

import { formatHtmlFragment } from '../../core/utils/renderer.ts';

describe('formatHtmlFragment', () => {
    it('formats a compressed fragment without adding <html>/<body>', () => {
        const out = formatHtmlFragment(
            '<section data-block-id="a"><h1>Hi</h1><a href="{{MKL_PAGE:about}}">About</a></section>',
        );

        expect(out).not.toMatch(/<html|<body/i);
        expect(out.split('\n').length).toBeGreaterThan(1);
        expect(out).toContain('data-block-id="a"');
        expect(out).toContain('{{MKL_PAGE:about}}');
    });
});
