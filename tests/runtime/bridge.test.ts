// @vitest-environment happy-dom

/*
npx vitest run tests/runtime/bridge.test.ts
*/

import { describe, expect, it, vi } from 'vitest';

import {
    mountComponents,
    registerComponent,
    unmountElement,
} from '../../core/runtime/bridge/register.ts';

describe('HTML Editor runtime bridge', () => {
    it('is exposed on window and not ready until the Runtime says so', () => {
        const bridge = window.__MAKELIER_RUNTIME__;

        expect(bridge?.version).toBe(1);
        expect(bridge?.ready).toBe(false);
        expect(bridge?.mountComponents).toBe(mountComponents);
        expect(bridge?.unmountElement).toBe(unmountElement);
    });

    it('returns the registered Template by slug', () => {
        const template = vi.fn();

        registerComponent('bridge-test', template as never, () => {});

        expect(window.__MAKELIER_RUNTIME__?.getTemplate('bridge-test'))
            .toBe(template);
        expect(window.__MAKELIER_RUNTIME__?.getTemplate('nope'))
            .toBeUndefined();
    });

    it('remounts a replaced element after its cleanup ran', () => {
        const cleanup = vi.fn();
        const controller = vi.fn(() => cleanup);

        registerComponent('bridge-remount', (() => {}) as never, controller);

        const old = document.createElement('div');

        old.setAttribute('data-component', 'bridge-remount');
        document.body.appendChild(old);
        mountComponents(document.body);

        // What the Editor does for one edited Block.
        unmountElement(old);

        const next = document.createElement('div');

        next.setAttribute('data-component', 'bridge-remount');
        old.replaceWith(next);
        mountComponents(document.body);

        expect(cleanup).toHaveBeenCalledTimes(1);
        expect(controller).toHaveBeenCalledTimes(2);
    });
});
