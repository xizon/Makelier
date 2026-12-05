
import {
    parseHtml,
    printHtml,
} from '../engines/html-formatter/index.ts';

/**
 * Format a complete HTML document.
 */
export function formatHtml(html: string): string {
    const ast = parseHtml(html, {
        documentMode: 'document',
    });

    return printHtml(ast);
}

/**
 * Format an HTML fragment (no <html>/<head>/<body> wrapper).
 *
 * Same engine as `formatHtml()`, so exported fragments look like the built pages.
 */
export function formatHtmlFragment(html: string): string {
    const ast = parseHtml(html, {
        documentMode: 'fragment',
    });

    return printHtml(ast);
}
