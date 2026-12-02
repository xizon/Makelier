/*
npx vitest run tests/export/html-ed/session.test.ts
*/

import { describe, expect, it } from 'vitest';

import {
    countEdits,
    createSession,
    diffAttributes,
    isUnchanged,
    restoreSession,
    SESSION_KIND,
    SESSION_VERSION,
} from '../../../core/export/html-ed/app/utils/session.ts';

import type {
    EditorProject,
} from '../../../core/export/html-ed/project-loader.ts';

function createProject(): EditorProject {
    return {
        version: 1,
        blocks: [
            {
                name: 'hero',
                title: 'Hero',
                manifest: { name: 'hero' },
                config: {
                    name: 'hero',
                    attributes: {
                        title: { type: 'string' },
                        tags: { type: 'array' },
                    },
                },
            },
        ],
        pages: [
            {
                path: 'home.html',
                blocks: [
                    {
                        id: 'hero-001',
                        name: 'hero',
                        attributes: { title: 'Hello', tags: ['a'] },
                    },
                ],
            },
            {
                path: 'about.html',
                blocks: [
                    {
                        id: 'hero-001',
                        name: 'hero',
                        attributes: { title: 'About', tags: [] },
                    },
                ],
            },
        ],
    } as unknown as EditorProject;
}

describe('diffAttributes / isUnchanged', () => {
    it('reports only the changed attributes, comparing deeply', () => {
        expect(
            diffAttributes(
                { title: 'a', tags: ['x', 'y'] },
                { title: 'b', tags: ['x', 'y'] },
            ),
        ).toEqual({ title: 'b' });

        expect(
            diffAttributes({ tags: ['x'] }, { tags: ['x', 'y'] }),
        ).toEqual({ tags: ['x', 'y'] });
    });

    it('detects an edit that went back to the exported value', () => {
        const instance = createProject().pages[0].blocks[0];

        expect(isUnchanged(instance, { ...instance.attributes })).toBe(true);
        expect(isUnchanged(instance, { title: 'X', tags: ['a'] })).toBe(false);
    });
});

describe('createSession', () => {
    it('stores only what differs, and counts per page', () => {
        const project = createProject();

        const session = createSession(project, {
            'home.html': {
                'hero-001': { title: 'Changed', tags: ['a'] },
            },
            // Same as exported: not an edit.
            'about.html': {
                'hero-001': { title: 'About', tags: [] },
            },
        });

        expect(session.kind).toBe(SESSION_KIND);
        expect(session.version).toBe(SESSION_VERSION);
        expect(session.pages).toEqual({
            'home.html': {
                'hero-001': { name: 'hero', set: { title: 'Changed' } },
            },
        });
    });

    it('ignores Blocks that are not in the project', () => {
        const session = createSession(createProject(), {
            'home.html': { 'ghost-001': { title: 'x' } },
        });

        expect(session.pages).toEqual({});
    });
});

describe('restoreSession', () => {
    it('round-trips through JSON, and follows a changed baseline', () => {
        const project = createProject();

        const json = JSON.stringify(
            createSession(project, {
                'home.html': {
                    'hero-001': { title: 'Changed', tags: ['a'] },
                },
            }),
        );

        // The site was rebuilt: the untouched attribute changed.
        const rebuilt = createProject();

        rebuilt.pages[0].blocks[0].attributes.tags = ['a', 'new'];

        const result = restoreSession(rebuilt, JSON.parse(json));

        expect(result?.applied).toBe(1);
        expect(result?.edits['home.html']['hero-001']).toEqual({
            title: 'Changed',
            tags: ['a', 'new'],
        });
        expect(countEdits(result!.edits)).toBe(1);
    });

    it('skips pages, Blocks and attributes that no longer exist', () => {
        const project = createProject();

        const result = restoreSession(project, {
            kind: SESSION_KIND,
            version: SESSION_VERSION,
            pages: {
                'gone.html': {
                    'hero-001': { name: 'hero', set: { title: 'x' } },
                },
                'home.html': {
                    'hero-009': { name: 'hero', set: { title: 'x' } },
                    // The ID now belongs to another kind of Block.
                    'hero-001': { name: 'footer', set: { title: 'x' } },
                },
                'about.html': {
                    // Only an attribute that was removed from the Block.
                    'hero-001': { name: 'hero', set: { removed: 1 } },
                },
            },
        });

        expect(result?.applied).toBe(0);
        expect(result?.skipped).toBe(4);
        expect(result?.edits).toEqual({});
    });

    it('drops unknown attributes but keeps the known ones', () => {
        const result = restoreSession(createProject(), {
            kind: SESSION_KIND,
            version: SESSION_VERSION,
            pages: {
                'home.html': {
                    'hero-001': {
                        name: 'hero',
                        set: { title: 'Kept', removed: 'dropped' },
                    },
                },
            },
        });

        expect(result?.edits['home.html']['hero-001']).toEqual({
            title: 'Kept',
            tags: ['a'],
        });
    });

    it('rejects anything that is not a session of this Editor', () => {
        const project = createProject();

        expect(restoreSession(project, null)).toBeNull();
        expect(restoreSession(project, 'text')).toBeNull();
        expect(restoreSession(project, { pages: {} })).toBeNull();
        expect(
            restoreSession(project, {
                kind: SESSION_KIND,
                version: SESSION_VERSION + 1,
                pages: {},
            }),
        ).toBeNull();
    });
});
