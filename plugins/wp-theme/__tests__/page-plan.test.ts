import { describe, expect, it } from 'vitest';

import { wpTarget } from '../../../core/engines/semantic-html/index.ts';
import { planPage } from '../page-plan.ts';

const options = { enabled: true, slotAttribute: 'data-slot' };
const plan = (name: string, html = '<main>x</main>') => planPage(name, html, wpTarget.routes, options);

describe('planPage', () => {
    it('keeps the old rule for folders without a route', () => {
        const result = plan('terms');

        expect(result.mode).toBe('customizer');
        expect(result.matched).toBe(false);
        expect(result.route.template).toBe('templates/page-terms.html');
        expect(result.wpSlug).toBe('terms');
    });

    it('keeps "index" as the front page', () => {
        const result = plan('index');

        expect(result.route.template).toBe('templates/front-page.html');
        expect(result.route.front).toBe(true);
        expect(result.mode).toBe('customizer');
    });

    it('page-<slug> without slots stays an editable page named <slug>', () => {
        const result = plan('page-home');

        expect(result.mode).toBe('customizer');
        expect(result.route.template).toBe('templates/page-home.html');
        expect(result.wpSlug).toBe('home');
    });

    it('page-<slug> with slots becomes a template', () => {
        expect(plan('page-home', '<p data-slot="site-title">x</p>').mode).toBe('template');
    });

    it('an unmatched folder with slots is compiled as page-<name>', () => {
        const result = plan('terms', '<p data-slot="site-title">x</p>');

        expect(result.mode).toBe('template');
        expect(result.route.template).toBe('templates/page-terms.html');
    });

    it('dynamic templates and parts always go through the engine', () => {
        for (const name of ['single', 'archive', '404', 'default', 'parts-footer']) {
            expect(plan(name).mode).toBe('template');
        }
    });

    it('does nothing when the engine is switched off', () => {
        const result = planPage('single', '<p data-slot="title">x</p>', wpTarget.routes, { ...options, enabled: false });

        expect(result.mode).toBe('customizer');
        expect(result.route.template).toBe('templates/page-single.html');
    });
});
