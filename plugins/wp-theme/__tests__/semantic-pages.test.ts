import { describe, expect, it } from 'vitest';

import { generateSemanticPagesPhp } from '../theme-exporter.ts';
import { resolveThemeInfo } from '../theme-info.ts';

import type { SiteContext } from '../../../core/utils/types.ts';

const info = resolveThemeInfo({ name: 'demo', config: {} } as unknown as SiteContext);

describe('generateSemanticPagesPhp', () => {
    const route = (name: string, kind: 'template' | 'part') => ({
        key: name, slug: '', template: `${kind}s/${name}.html`, kind, name, front: false,
    });

    const php = generateSemanticPagesPhp(info, [
        {
            page: { bodyClass: 'mkl-page mkl-page--archive' } as never,
            route: route('archive', 'template'),
            markup: '',
            cssHrefs: ['./assets/a.css'],
            jsHrefs: ['./assets/a.js'],
            mainQueryPerPage: 12,
        },
        {
            page: { bodyClass: 'mkl-page' } as never,
            route: route('footer', 'part'),
            markup: '',
            cssHrefs: [],
            jsHrefs: [],
        },
    ]);

    it('registers assets by kind and name', () => {
        expect(php).toContain("'template:archive'");
        expect(php).toContain("'part:footer'");
        expect(php).toContain('assets/site/assets/a.css');
    });

    it('lists the main query counts', () => {
        expect(php).toMatch(/_semantic_per_page\(\)[\s\S]*'archive' => 12/);
    });
});
