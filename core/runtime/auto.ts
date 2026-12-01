import { mountComponents } from './bridge/register.ts';
import { debugAll } from '../utils/debug.ts';

let cleanupComponents: (() => void) | undefined;

function start() {
    if (cleanupComponents) return;

    debugAll('[Makelier][RUNTIME][ONLY DEV] Runtime started ✅');

    cleanupComponents = mountComponents();

    // Let the HTML Editor know the initial mount has finished.
    if (window.__MAKELIER_RUNTIME__) {
        window.__MAKELIER_RUNTIME__.ready = true;
    }

    debugAll('[Makelier][RUNTIME][ONLY DEV] Components mounted ✅');
}

function stop() {  
    cleanupComponents?.();
    cleanupComponents = undefined;

    if (window.__MAKELIER_RUNTIME__) {
        window.__MAKELIER_RUNTIME__.ready = false;
    }
}

// Start after the DOM is ready.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
        once: true,
    });
} else {
    start();
}

// HMR support.
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        stop();
    });
}