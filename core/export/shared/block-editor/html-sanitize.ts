import type {
    SanitizeResult,
} from '../../../utils/types.ts';

/**
 * HTML sanitizing shared by the mini HTML editors (WordPress block editor
 * and HTML Editor). No framework imports, so either app can bundle it.
 */

const BLOCKED_TAGS = [
    'script',
    'style',
    'object',
    'embed',
    'applet',
    'frame',
    'frameset',
    'meta',
    'link',
    'base',
].join(',');

const URL_ATTRIBUTES = new Set([
    'href',
    'src',
    'xlink:href',
    'action',
    'formaction',
]);

const PRESENTATION_ATTRIBUTES = new Set([
    'style',
    'class',
    'id',
]);

/**
 * Remove everything from an HTML string that could run code
 * inside the WordPress admin: script-like elements, inline event
 * handlers, `srcdoc` and `javascript:` URLs.
 *
 * `stripPresentation` additionally drops `style`, `class` and `id`
 * attributes; it is used for pasted content (Word, web pages ...).
 */
export function sanitizeHtml(
    html: string,
    options: { stripPresentation?: boolean } = {},
): SanitizeResult {
    if (typeof DOMParser === 'undefined') {
        return { html, changed: false };
    }

    const doc = new DOMParser().parseFromString(
        `<!doctype html><body>${html}`,
        'text/html',
    );

    let changed = false;

    doc.body.querySelectorAll(BLOCKED_TAGS).forEach((element) => {
        element.remove();
        changed = true;
    });

    doc.body.querySelectorAll('*').forEach((element) => {
        for (const attribute of Array.from(element.attributes)) {
            const name = attribute.name.toLowerCase();

            const compactValue = attribute.value
                // eslint-disable-next-line no-control-regex
                .replace(/[\u0000-\u0020]/g, '')
                .toLowerCase();

            const unsafe =
                name.startsWith('on') ||
                name === 'srcdoc' ||
                (
                    URL_ATTRIBUTES.has(name) &&
                    /^(javascript|vbscript):/.test(compactValue)
                );

            if (unsafe) {
                element.removeAttribute(attribute.name);
                changed = true;
                continue;
            }

            if (
                options.stripPresentation &&
                PRESENTATION_ATTRIBUTES.has(name)
            ) {
                element.removeAttribute(attribute.name);
            }
        }
    });

    return {
        html: doc.body.innerHTML,
        changed,
    };
}

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function isUnsafeUrl(url: string): boolean {
    return /^(javascript|vbscript):/i.test(
        // eslint-disable-next-line no-control-regex
        url.replace(/[\u0000-\u0020]/g, ''),
    );
}

