import type {
    MakelierRuntimeBridge,
} from '../../../../runtime/bridge/register.ts';

/**
 * Access to the Runtime inside the preview iframe.
 *
 * The page's own bundle owns every Block's Template and controller
 * (mount / cleanup). The Editor reaches them through
 * `window.__MAKELIER_RUNTIME__`, which the Runtime exposes.
 */

export function getRuntime(
    win: Window | null | undefined,
): MakelierRuntimeBridge | null {
    try {
        return (win as (Window & {
            __MAKELIER_RUNTIME__?: MakelierRuntimeBridge;
        }) | null | undefined)?.__MAKELIER_RUNTIME__ ?? null;
    } catch {
        return null;
    }
}

/**
 * Wait until the page has finished its initial mount.
 *
 * Resolves with null when the page was built without the bridge
 * (an old build): the site has to be rebuilt first.
 */
export async function waitForRuntime(
    win: Window | null | undefined,
    timeout = 10000,
): Promise<MakelierRuntimeBridge | null> {
    const started = Date.now();

    while (Date.now() - started < timeout) {
        const runtime = getRuntime(win);

        if (runtime?.ready) {
            return runtime;
        }

        await new Promise((resolve) => setTimeout(resolve, 50));
    }

    // Not flagged ready, but the bridge exists: still usable.
    return getRuntime(win);
}

/**
 * Run the cleanup functions of a Block that is about to be removed:
 * its nested components, itself, and its parent component.
 *
 * The parent is included because a container controller (for example a
 * stack of scenes) typically captured its children when it was mounted.
 */
export function unmountBlockTree(
    runtime: MakelierRuntimeBridge,
    element: HTMLElement,
    parent: HTMLElement | null,
): void {
    Array.from(
        element.querySelectorAll<HTMLElement>('[data-component]'),
    )
        .reverse()
        .forEach((child) => runtime.unmountElement(child));

    runtime.unmountElement(element);

    if (parent) {
        runtime.unmountElement(parent);
    }
}

/**
 * Mount the new markup. `mountComponents` skips elements that are
 * already mounted, so siblings are left untouched and only the parent
 * (unmounted above) and the new subtree are mounted.
 */
export function mountBlockTree(
    runtime: MakelierRuntimeBridge,
    scope: ParentNode,
): void {
    runtime.mountComponents(scope);
}
