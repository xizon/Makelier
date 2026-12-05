
/**
 * Convert an attribute name into a readable label.
 *
 * Examples:
 * heroTitle -> Hero Title
 * cta_label -> Cta Label
 */
export function humanizeLabel(name: string): string {
    const label = name
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Attribute names that most likely hold an image URL.
 *
 * Only a hint: the text field stays available, so a false positive
 * just adds an extra "Select image" button.
 */
export function isImageName(name: string): boolean {
    return /(image|img|photo|picture|thumbnail|poster|avatar|src)$/i
        .test(name);
}

/**
 * Attribute names that most likely hold a CSS color.
 */
export function isColorName(name: string): boolean {
    return /colou?r$/i.test(name);
}

/**
 * Turn pasted SVG markup into a data URI for the preview image.
 *
 * Returns null unless the value is a complete <svg>…</svg> element.
 * An <img> never runs scripts, so a pasted SVG cannot execute inside
 * the editor. Inline SVG usually has no xmlns, which a standalone
 * image needs, so it is added when missing.
 */
export function toSvgPreviewSrc(markup: string): string | null {
    const svg = markup.trim();
    const open = /^<svg\b[^>]*>/i.exec(svg);

    if (!open || !/<\/svg\s*>$/i.test(svg)) {
        return null;
    }

    const withNamespace = /\sxmlns\s*=/.test(open[0])
        ? svg
        : svg.replace(
            /^<svg\b/i,
            '<svg xmlns="http://www.w3.org/2000/svg"',
        );

    return 'data:image/svg+xml;charset=utf-8,'
        + encodeURIComponent(withNamespace);
}
