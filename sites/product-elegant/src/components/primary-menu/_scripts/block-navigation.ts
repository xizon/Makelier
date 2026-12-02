
/**
 * Block Navigation
 *
 * Provides bidirectional navigation between an external navigation list
 * and a scrollable preview document.
 *
 * Features:
 * - Cache target elements' document coordinates after page layout settles.
 * - Scroll to a target using cached coordinates instead of scrollIntoView().
 * - Detect the currently active target during manual scrolling.
 * - Support custom scroll offsets and activation thresholds.
 * - Recalculate cached coordinates when the viewport changes.
 * - Wait for page loading and media resources before the initial capture.
 * - Respect the user's reduced-motion preference.
 *
 * Designed to work with iframe documents and other scrollable windows.
 */

/*
Usage:

---------------------------
Base:
---------------------------
const navigation = createScrollNavigation(window, {
    getTargetIds: () => {
        return Array.from(
            document.querySelectorAll<HTMLElement>('[data-section]'),
        )
            .map((element) => element.dataset.section ?? '')
            .filter(Boolean);
    },

    getTargetElement: (id) => {
        return document.querySelector<HTMLElement>(
            `[data-section="${CSS.escape(id)}"]`,
        );
    },

    onActiveChange: (id) => {
        updateActiveNavigation(id);
    },

    getScrollOffset: () => {
        return header.offsetHeight;
    },

    threshold: 0.3,
});


---------------------------
Click event:
---------------------------
navigation.scrollTo(sectionId);


---------------------------
Refresh:
---------------------------
const handleResize = () => {
    scrollNavigation.refresh();
};
window.addEventListener('resize', handleResize);


---------------------------
Destroy:
---------------------------
navigation.destroy();


---------------------------
Update current "active id":
// It only updates the "currently active ID" recorded internally by the navigation component; 
// it does not trigger `onActiveChange`, nor does it perform any scrolling.
---------------------------
const navigation = createScrollNavigation(...);

// The selection is generated in some other way (for example, by clicking on a block inside an iframe):
navigation.setActive('carousel-001');   // Tell the navigation system, "This is the currently selected item."
navigation.setActive(null);             // Clear
*/

export interface ScrollNavigationOptions {
    /** Return the IDs of all navigable targets, in document order. */
    getTargetIds: () => string[];

    /** Resolve a target ID to its corresponding HTML element. */
    getTargetElement: (id: string) => HTMLElement | null;

    /** Called when manual scrolling changes the active target. */
    onActiveChange: (id: string) => void;

    /** Additional offset applied when scrolling to a target. */
    getScrollOffset?: () => number;

    /** Viewport height ratio used to determine the active target. */
    threshold?: number;

    /**
     * Prepare the document before its initial coordinate capture.
     * Useful for resetting an initial URL hash or other scroll position.
     */
    prepareInitialCapture?: () => Promise<void>;
}

export interface ScrollNavigation {
    /** Scroll the preview window to the specified target ID. */
    scrollTo: (id: string) => void;

    /**
     * Recalculate cached target coordinates when the layout changes.
     * With `silent`, the active target is not re-evaluated, so no
     * `onActiveChange` is fired (used after the content was edited).
     */
    refresh: (force?: boolean, silent?: boolean) => void;

    /**
     * Tell the navigation which target is active without notifying
     * `onActiveChange` (the selection was made by something else, such
     * as a click inside the preview).
     */
    setActive: (id: string | null) => void;

    /** Remove event listeners and cancel pending tasks. */
    destroy: () => void;
}

/**
 * Create a scroll navigation controller for a scrollable window.
 *
 * Target positions are cached in document coordinates so navigation
 * remains stable even when sections overlap or their visibility changes.
 */
export function createScrollNavigation(
    win: Window,
    options: ScrollNavigationOptions,
): ScrollNavigation {
    const {
        getTargetIds,
        getTargetElement,
        onActiveChange,
        getScrollOffset = () => 0,
        threshold = 0.3,
        prepareInitialCapture,
    } = options;

    const topCache = new Map<string, number>();

    let hasRecordedInitialCache = false;
    let hasPreparedInitialCapture = false;
    let isProgrammaticScroll = false;
    let currentActiveId: string | null = null;
    let cancelled = false;

    let scrollFrame: number | null = null;
    let scrollIdleTimer: number | null = null;
    let scrollMaxTimer: number | null = null;

    // Last time the user themselves scrolled or pressed a key / button
    // in the preview. Only scrolling that follows such input may change
    // the active target.
    let lastUserInputAt = 0;
    let settleTimer: number | null = null;
    let maxWaitTimer: number | null = null;

    let lastViewportWidth = win.innerWidth;
    let lastViewportHeight = win.innerHeight;

    const reduceMotion = win.matchMedia(
        '(prefers-reduced-motion: reduce)',
    ).matches;

    // Capture target positions relative to the document.
    function captureTopCache(force = false, silent = false): void {
        if (hasRecordedInitialCache && !force) {
            return;
        }

        if (force) {
            topCache.clear();
        }

        const currentScrollY = win.scrollY;

        for (const id of getTargetIds()) {
            const element = getTargetElement(id);

            if (!element) {
                continue;
            }

            topCache.set(
                id,
                Math.round(
                    currentScrollY + element.getBoundingClientRect().top,
                ),
            );
        }

        if (topCache.size === 0) {
            return;
        }

        hasRecordedInitialCache = true;
        lastViewportWidth = win.innerWidth;
        lastViewportHeight = win.innerHeight;

        if (!silent) {
            updateActiveTarget();
        }
    }

    // Scroll events that no one asked for (animations, layout changes,
    // the settling of a smooth scroll) must never change the selection.
    const USER_INPUT_WINDOW = 1500;

    // Dragging the scrollbar produces scroll events without any other
    // input event, for as long as the button is held.
    let isDraggingScrollbar = false;

    function isUserDriven(): boolean {
        return (
            isDraggingScrollbar
            || Date.now() - lastUserInputAt < USER_INPUT_WINDOW
        );
    }

    function endProgrammaticScroll(): void {
        isProgrammaticScroll = false;

        if (scrollIdleTimer !== null) {
            win.clearTimeout(scrollIdleTimer);
            scrollIdleTimer = null;
        }

        if (scrollMaxTimer !== null) {
            win.clearTimeout(scrollMaxTimer);
            scrollMaxTimer = null;
        }
    }

    // The programmatic scroll is over once the scroll position stops
    // changing (or `scrollend` fires), however long the smooth scroll
    // takes. A fixed timer was too short for long pages.
    function armScrollIdleTimer(delay = 150): void {
        if (scrollIdleTimer !== null) {
            win.clearTimeout(scrollIdleTimer);
        }

        scrollIdleTimer = win.setTimeout(endProgrammaticScroll, delay);
    }

    function handleUserInput(): void {
        lastUserInputAt = Date.now();

        // The user takes over: stop ignoring scroll events.
        if (isProgrammaticScroll) {
            endProgrammaticScroll();
        }
    }

    // Determine the active target from the current scroll position.
    function updateActiveTarget(): void {
        if (
            isProgrammaticScroll
            || !hasRecordedInitialCache
        ) {
            return;
        }

        const currentY =
            win.scrollY + win.innerHeight * threshold;

        const currentTarget = Array.from(topCache.entries())
            .sort((a, b) => a[1] - b[1])
            .filter(([, top]) => top <= currentY)
            .at(-1);

        if (!currentTarget) {
            return;
        }

        const [id] = currentTarget;

        if (id === currentActiveId) {
            return;
        }

        currentActiveId = id;
        onActiveChange(id);
    }

    // Throttle scroll handling with requestAnimationFrame.
    function handleScroll(): void {
        if (cancelled) {
            return;
        }

        if (isProgrammaticScroll) {
            // Still scrolling towards the clicked target.
            armScrollIdleTimer();

            return;
        }

        if (
            !hasRecordedInitialCache
            || scrollFrame !== null
            || !isUserDriven()
        ) {
            return;
        }

        scrollFrame = win.requestAnimationFrame(() => {
            scrollFrame = null;

            if (!cancelled) {
                updateActiveTarget();
            }
        });
    }

    // Scroll to a target using its cached document coordinate.
    function scrollTo(id: string): void {
        const element = getTargetElement(id);

        if (!element) {
            return;
        }

        if (!hasRecordedInitialCache) {
            captureTopCache();
        }

        const cachedTop = topCache.get(id);

        const rawTop =
            typeof cachedTop === 'number'
                ? cachedTop
                : Math.round(
                    win.scrollY + element.getBoundingClientRect().top,
                );

        // The requested target is the active one, whatever is scrolled
        // into view next to it (for example a nested Block that starts
        // at the same position as its container).
        currentActiveId = id;
        isProgrammaticScroll = true;
        lastUserInputAt = 0;

        win.scrollTo({
            top: Math.max(0, rawTop - getScrollOffset()),
            behavior: reduceMotion ? 'auto' : 'smooth',
        });

        // No scroll event follows when the target is already in place.
        armScrollIdleTimer(reduceMotion ? 50 : 200);

        if (scrollMaxTimer !== null) {
            win.clearTimeout(scrollMaxTimer);
        }

        scrollMaxTimer = win.setTimeout(endProgrammaticScroll, 4000);
    }

    // Refresh cached coordinates after viewport changes.
    function handleResize(): void {
        const widthChanged =
            Math.abs(win.innerWidth - lastViewportWidth) > 1;

        const heightChanged =
            Math.abs(win.innerHeight - lastViewportHeight) > 1;

        if (
            (widthChanged || heightChanged)
            && win.scrollY <= 1
        ) {
            captureTopCache(true);
        }
    }

    // Wait for document loading and media resources before capturing.
    function waitForMediaAndCapture(): () => void {
        const cleanups: Array<() => void> = [];

        function scheduleCapture(): void {
            if (cancelled) {
                return;
            }

            win.requestAnimationFrame(() => {
                if (cancelled) {
                    return;
                }

                win.requestAnimationFrame(() => {
                    if (cancelled) {
                        return;
                    }

                    if (settleTimer !== null) {
                        win.clearTimeout(settleTimer);
                    }

                    settleTimer = win.setTimeout(() => {
                        if (cancelled) {
                            return;
                        }

                        void (async () => {
                            if (!hasPreparedInitialCapture) {
                                hasPreparedInitialCapture = true;
                                await prepareInitialCapture?.();
                            }

                            if (!cancelled) {
                                captureTopCache();
                            }
                        })();
                    }, 150);
                });
            });
        }

        const mediaPromises: Promise<void>[] = [];

        for (const img of Array.from(
            win.document.querySelectorAll<HTMLImageElement>('img'),
        )) {
            if (img.complete) {
                continue;
            }

            mediaPromises.push(
                new Promise<void>((resolve) => {
                    const onDone = () => {
                        img.removeEventListener('load', onDone);
                        img.removeEventListener('error', onDone);
                        resolve();
                    };

                    img.addEventListener('load', onDone, { once: true });
                    img.addEventListener('error', onDone, { once: true });

                    cleanups.push(() => {
                        img.removeEventListener('load', onDone);
                        img.removeEventListener('error', onDone);
                    });
                }),
            );
        }

        for (const video of Array.from(
            win.document.querySelectorAll<HTMLVideoElement>('video'),
        )) {
            if (video.readyState >= 1) {
                continue;
            }

            mediaPromises.push(
                new Promise<void>((resolve) => {
                    const onDone = () => {
                        video.removeEventListener(
                            'loadedmetadata',
                            onDone,
                        );
                        video.removeEventListener('error', onDone);
                        resolve();
                    };

                    video.addEventListener(
                        'loadedmetadata',
                        onDone,
                        { once: true },
                    );
                    video.addEventListener('error', onDone, { once: true });

                    cleanups.push(() => {
                        video.removeEventListener(
                            'loadedmetadata',
                            onDone,
                        );
                        video.removeEventListener('error', onDone);
                    });
                }),
            );
        }

        const loadPromise =
            win.document.readyState === 'complete'
                ? Promise.resolve()
                : new Promise<void>((resolve) => {
                    const onLoad = () => {
                        win.removeEventListener('load', onLoad);
                        resolve();
                    };

                    win.addEventListener('load', onLoad, {
                        once: true,
                    });

                    cleanups.push(() => {
                        win.removeEventListener('load', onLoad);
                    });
                });

        Promise.all([
            loadPromise,
            ...mediaPromises,
        ]).then(scheduleCapture);

        if (
            win.document.readyState === 'complete'
            && mediaPromises.length === 0
        ) {
            scheduleCapture();
        }

        maxWaitTimer = win.setTimeout(scheduleCapture, 2500);

        return () => {
            cleanups.forEach((cleanup) => cleanup());
        };
    }

    const cleanupMediaWaiter = waitForMediaAndCapture();

    win.addEventListener('scroll', handleScroll, {
        passive: true,
    });

    win.addEventListener('resize', handleResize);

    // A press on the scrollbar targets the root element; a press on
    // content (which is how a Block is clicked) does not count.
    function handlePointerDown(event: PointerEvent): void {
        const root = win.document.documentElement;

        if (
            event.target === root
            && event.clientX >= 0
        ) {
            isDraggingScrollbar = true;
            handleUserInput();
        }
    }

    function handlePointerUp(): void {
        if (isDraggingScrollbar) {
            isDraggingScrollbar = false;
            lastUserInputAt = Date.now();
        }
    }

    win.addEventListener('pointerdown', handlePointerDown, {
        passive: true,
    });
    win.addEventListener('pointerup', handlePointerUp, {
        passive: true,
    });
    win.addEventListener('pointercancel', handlePointerUp, {
        passive: true,
    });

    const userInputEvents = [
        'wheel',
        'touchstart',
        'touchmove',
        'keydown',
    ] as const;

    for (const type of userInputEvents) {
        win.addEventListener(type, handleUserInput, {
            passive: true,
        });
    }

    return {
        scrollTo,

        setActive(id: string | null): void {
            currentActiveId = id;
        },

        refresh(force = false, silent = false): void {
            captureTopCache(force, silent);
        },

        destroy(): void {
            cancelled = true;

            cleanupMediaWaiter();

            if (scrollFrame !== null) {
                win.cancelAnimationFrame(scrollFrame);
            }

            if (settleTimer !== null) {
                win.clearTimeout(settleTimer);
            }

            if (maxWaitTimer !== null) {
                win.clearTimeout(maxWaitTimer);
            }

            endProgrammaticScroll();

            for (const type of userInputEvents) {
                win.removeEventListener(type, handleUserInput);
            }

            win.removeEventListener('pointerdown', handlePointerDown);
            win.removeEventListener('pointerup', handlePointerUp);
            win.removeEventListener('pointercancel', handlePointerUp);

            win.removeEventListener('scroll', handleScroll);
            win.removeEventListener('resize', handleResize);
        },
    };
}
