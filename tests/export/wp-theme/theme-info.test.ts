import { describe, expect, it } from 'vitest';

import { resolveThemeInfo } from '../../../core/export/wp-theme/theme-info.ts';

function site(overrides: Record<string, unknown> = {}, name = 'product-elegant') {
    return {
        name,
        config: { title: 'Product Elegant', version: '2.1.0', lang: 'en', ...overrides },
    } as never;
}

describe('resolveThemeInfo', () => {
    it('derives identifiers from the site', () => {
        const info = resolveThemeInfo(site());

        expect(info.slug).toBe('mkl-product-elegant');
        expect(info.phpPrefix).toBe('mkl_product_elegant');
        expect(info.constPrefix).toBe('MKL_PRODUCT_ELEGANT');
        expect(info.classPrefix).toBe('Mkl_Product_Elegant');
        expect(info.title).toBe('Product Elegant');
        expect(info.version).toBe('2.1.0');
    });

    it('follows the Twenty Twenty-Five minimum versions', () => {
        const info = resolveThemeInfo(site());

        expect(info.requiresWp).toBe('6.7');
        expect(info.requiresPhp).toBe('7.2');
    });

    it('uses site.json overrides', () => {
        const info = resolveThemeInfo(site({
            wordpress: { themeName: 'Acme', themeSlug: 'Acme Theme' },
        }));

        expect(info.title).toBe('Acme');
        expect(info.slug).toBe('acme-theme');
    });

    it('falls back to 1.0.0 for an invalid version', () => {
        expect(resolveThemeInfo(site({ version: 'next' })).version).toBe('1.0.0');
    });

    it('always gives valid PHP identifiers, even for a non-Latin name', () => {
        const info = resolveThemeInfo(site({ title: '产品' }, '产品'));

        expect(info.slug).toMatch(/^[a-z][a-z0-9-]*$/);
        expect(info.phpPrefix).toMatch(/^[a-z][a-z0-9_]*$/);
        expect(info.classPrefix).toMatch(/^[A-Z][A-Za-z0-9_]*$/);
    });

    it('removes line breaks and comment terminators from text', () => {
        const info = resolveThemeInfo(site({ description: 'a */\nb' }));

        expect(info.description).not.toMatch(/\*\/|\n/);
    });
});