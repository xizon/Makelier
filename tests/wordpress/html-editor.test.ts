// @vitest-environment happy-dom

/*
npx vitest run tests/wordpress/html-editor.test.ts
*/

import { describe, expect, it } from 'vitest';

import { sanitizeHtml } from '../../core/export/wordpress/editor-controls/html-editor.ts';

describe('sanitizeHtml', () => {
    it('keeps normal formatting untouched', () => {
        const html = '<h2>Title</h2><p>Hello <strong>world</strong> <a href="https://example.com">link</a></p><ul><li>One</li></ul>';

        const result = sanitizeHtml(html);

        expect(result.html).toBe(html);
        expect(result.changed).toBe(false);
    });

    it('removes script and style elements', () => {
        const result = sanitizeHtml(
            '<style>body{display:none}</style><p>Hi</p><script>alert(1)</script>',
        );

        expect(result.html).toBe('<p>Hi</p>');
        expect(result.changed).toBe(true);
    });

    it('removes inline event handlers', () => {
        const result = sanitizeHtml('<img src="a.png" onerror="alert(1)"><p onclick="x()">Hi</p>');

        expect(result.html).not.toContain('onerror');
        expect(result.html).not.toContain('onclick');
        expect(result.html).toContain('src="a.png"');
        expect(result.changed).toBe(true);
    });

    it('removes javascript: URLs, even when obfuscated', () => {
        const result = sanitizeHtml(
            '<a href="javascript:alert(1)">a</a><a href=" Java\tScript:alert(1)">b</a><a href="/ok">c</a>',
        );

        expect(result.html).not.toMatch(/javascript/i);
        expect(result.html).toContain('href="/ok"');
        expect(result.changed).toBe(true);
    });

    it('removes srcdoc from iframes but keeps the iframe', () => {
        const result = sanitizeHtml(
            '<iframe srcdoc="<script>1</script>"></iframe>',
        );

        expect(result.html).toContain('<iframe');
        expect(result.html).not.toContain('srcdoc');
    });

    it('strips style, class and id from pasted content only when asked', () => {
        const html = '<p class="MsoNormal" style="color:red" id="x">Hi</p>';

        expect(sanitizeHtml(html).html).toBe(html);

        const pasted = sanitizeHtml(html, { stripPresentation: true });

        expect(pasted.html).toBe('<p>Hi</p>');
        // Presentation clean-up is not a security removal.
        expect(pasted.changed).toBe(false);
    });
});
