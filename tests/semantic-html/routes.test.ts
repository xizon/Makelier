import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
    loadRoutes,
    matchRoute,
    wpTarget,
} from '../../core/engines/semantic-html/index.ts';

const table = wpTarget.routes;

describe('matchRoute (WordPress defaults)', () => {
    it('matches fixed keys', () => {
        expect(matchRoute('single', table)?.template).toBe('templates/single.html');
        expect(matchRoute('404', table)?.template).toBe('templates/404.html');
        expect(matchRoute('blog', table)?.template).toBe('templates/home.html');
        expect(matchRoute('default', table)?.template).toBe('templates/index.html');
    });

    it('fills {slug} from the folder name', () => {
        const match = matchRoute('page-home', table)!;

        expect(match.template).toBe('templates/page-home.html');
        expect(match.slug).toBe('home');
        expect(match.kind).toBe('template');
    });

    it('maps parts-<slug> to parts/', () => {
        const match = matchRoute('parts-footer', table)!;

        expect(match.template).toBe('parts/footer.html');
        expect(match.kind).toBe('part');
        expect(match.name).toBe('footer');
    });

    it('prefers a fixed key over a pattern', () => {
        expect(matchRoute('single', table)?.key).toBe('single');
        expect(matchRoute('single-product', table)?.key).toBe('single-{slug}');
    });

    it('does not match a pattern without a slug', () => {
        expect(matchRoute('page-', table)).toBeNull();
    });

    it('returns null for folders without a route (the old rule applies)', () => {
        expect(matchRoute('terms', table)).toBeNull();
        expect(matchRoute('privacy', table)).toBeNull();
        expect(matchRoute('home', table)).toBeNull();
    });

    it('rejects a template path outside templates/ and parts/', () => {
        expect(() => matchRoute('x', { x: { template: 'inc/x.php' } })).toThrow(/templates/);
    });

    it('rejects {slug} in a fixed key', () => {
        expect(() => matchRoute('x', { x: { template: 'templates/{slug}.html' } }))
            .toThrow(/\{slug\}/);
    });
});

describe('loadRoutes', () => {
    let root: string;

    beforeAll(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-routes-'));
    });

    afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

    it('uses the defaults without a map file', () => {
        const loaded = loadRoutes(root, wpTarget);

        expect(loaded.file).toBeNull();
        expect(loaded.table['single']).toBeDefined();
    });

    it('merges the map file over the defaults', () => {
        fs.writeFileSync(path.join(root, wpTarget.mapFile), JSON.stringify({
            'static-{slug}': { template: 'templates/page-{slug}.html' },
            '404': { template: 'templates/not-found.html' },
            'tag': null,
            '$autoParts': false,
        }));

        const loaded = loadRoutes(root, wpTarget);

        expect(matchRoute('static-about', loaded.table)?.template).toBe('templates/page-about.html');
        expect(matchRoute('404', loaded.table)?.template).toBe('templates/not-found.html');
        expect(loaded.table['tag']).toBeUndefined();
        expect(loaded.table['single']).toBeDefined();
        expect(loaded.settings.autoParts).toBe(false);
    });

    it('rejects an unknown setting and a bad entry', () => {
        fs.writeFileSync(path.join(root, wpTarget.mapFile), '{"$nope": 1}');
        expect(() => loadRoutes(root, wpTarget)).toThrow(/unknown setting/);

        fs.writeFileSync(path.join(root, wpTarget.mapFile), '{"single": {}}');
        expect(() => loadRoutes(root, wpTarget)).toThrow(/needs a "template"/);
    });
});
