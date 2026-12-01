/**
 * Resolve an asset path for display inside the Editor.
 *
 * Attribute values are relative to the exported pages (dist/), but the
 * Editor itself lives in dist/html-editor/, so a relative path such as
 * "./assets/images/a.jpg" has to be resolved one level up.
 */
export function resolvePreviewUrl(value: string): string {
    const trimmed = value.trim();

    if (
        !trimmed
        || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)   // http:, data:, blob: ...
        || trimmed.startsWith('//')
        || trimmed.startsWith('/')
        || trimmed.startsWith('#')
    ) {
        return trimmed;
    }

    return `../${trimmed.replace(/^\.\//, '')}`;
}
