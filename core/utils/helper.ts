
import fs, { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { PageDefinition, AstNode, ControlTagInfo } from '../utils/types.ts';
import { createHash } from 'node:crypto';
import { Node } from 'ts-morph';
import {
    CONTROL_TAG_NAME,
} from '../utils/const.ts';


/**
 * Converts a string (such as camelCase, PascalCase, snake_case, or kebab-case)
 * into a human-readable title-cased string.
 *
 * Processing steps:
 * 1. Insert a space between a lowercase letter or digit and an uppercase letter.
 * 2. Replace underscores (`_`) and hyphens (`-`) with spaces.
 * 3. Collapse consecutive whitespace into a single space and trim leading/trailing spaces.
 * 4. Capitalize the first character of each word.
 *
 * @param value - The raw input string (e.g., `"user_firstName-id"` or `"getUserById"`).
 * @returns The formatted human-readable string (e.g., `"User First Name Id"` or `"Get User By Id"`).
 *
 * @example
 * humanizeLabel("helloWorld_test-case"); // => "Hello World Test Case"
 */
export function humanizeLabel(value: string): string {
    return value
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, (char) => char.toUpperCase());
}


/**
 * Check whether a value is a valid AST node.
 *
 * @param value - The value to check.
 * @returns True if the value contains the required AST node properties.
 */
export function isNode(value: unknown): value is AstNode {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof (value as AstNode).type === 'string' &&
        typeof (value as AstNode).start === 'number' &&
        typeof (value as AstNode).end === 'number'
    );
}

/**
 * Escape all non-ASCII characters using Unicode escape sequences.
 *
 * @param source - The source string to process.
 * @returns A string containing only ASCII characters.
 */
export function escapeNonAscii(source: string): string {
    return source.replace(/[^\x00-\x7F]/g, (char) => {
        return char
            .split('')
            .map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`)
            .join('');
    });
}

/**
 * Read and parse a JSON file.
 *
 * Returns null if the file does not exist or contains invalid JSON.
 *
 * @param file - Absolute or relative path to the JSON file.
 * @returns The parsed JSON value, or null if reading or parsing fails.
 */
export function readJson<T>(file: string): T | null {
    if (!existsSync(file)) {
        return null;
    }

    try {
        return JSON.parse(readFileSync(file, 'utf8')) as T;
    } catch {
        return null;
    }
}


/**
 * Escapes special regular expression characters in a string.
 *
 * Converts characters with special meaning in regular expressions into
 * their escaped equivalents, allowing the string to be used safely
 * as a literal pattern.
 *
 * @param value - The string to escape.
 * @returns The escaped string, safe to use in a regular expression.
 */
export function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Find the first existing file from a list of candidate filenames.
 *
 * Candidates are checked in the order they are provided.
 *
 * @param dir - Directory in which to search.
 * @param names - Candidate filenames to check.
 * @returns The full path of the first existing file, or null if none exists.
 */
export function firstExisting(dir: string, names: string[]): string | null {
    for (const name of names) {
        const file = path.join(dir, name);
        if (existsSync(file)) {
            return file;
        }
    }

    return null;
}

/**
 * Escape special HTML characters to prevent HTML injection.
 *
 * @param value - The text to escape.
 * @returns The HTML-safe string.
 */
export function escapeHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

/**
 * Generate a relative URL for a page definition.
 *
 * @param page - The page definition containing the HTML filename.
 * @returns A relative URL beginning with "./".
 */
export function pageHref(page: PageDefinition): string {
    return `./${page.htmlFileName}`;
}

/**
 * Check whether a file path is located inside a directory.
 *
 * The directory itself is also considered to be inside the directory.
 *
 * @param file - The file path to check.
 * @param directory - The directory used as the boundary.
 * @returns True if the file is inside the directory.
 */
export function isInsideDirectory(file: string, directory: string): boolean {
    const relative = path.relative(directory, file);

    return (
        relative === '' ||
        (!relative.startsWith('..' + path.sep) &&
            relative !== '..' &&
            !path.isAbsolute(relative))
    );
}

/**
 * Parse CLI arguments into command name and option values.
 *
 * Supports --site and --prefix in both separated and equals forms.
 * Unknown options and unexpected positional arguments throw errors.
 *
 * @param args - CLI arguments to parse.
 * @param options - Parsing options.
 * @param options.requireName - Whether a positional command name is required.
 * @returns Parsed command name, site name, and prefix override.
 * @throws Error if an argument is invalid or a required name is missing.
 */
export function parseArgs(
    args: string[],
    options: { requireName?: boolean } = {},
) {
    const { requireName = true } = options;
    let name: string | undefined;
    let siteName: string | undefined;
    let prefixOverride: string | undefined;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        if (arg === '--site') {
            siteName = args[++i];
            if (!siteName) throw new Error('Missing value for --site.');
        } else if (arg.startsWith('--site=')) {
            siteName = arg.slice('--site='.length);
            if (!siteName) throw new Error('Missing value for --site.');
        } else if (arg === '--prefix') {
            prefixOverride = args[++i];
            if (!prefixOverride) throw new Error('Missing value for --prefix.');
        } else if (arg.startsWith('--prefix=')) {
            prefixOverride = arg.slice('--prefix='.length);
            if (!prefixOverride) throw new Error('Missing value for --prefix.');
        } else if (arg.startsWith('--')) {
            throw new Error(`Unknown option: ${arg}`);
        } else if (!name) {
            name = arg;
        } else {
            throw new Error(`Unexpected argument: ${arg}`);
        }
    }

    if (requireName && !name) {
        throw new Error('Missing [name].');
    }

    return { name, siteName, prefixOverride };
}

/**
 * Convert a string into kebab-case.
 *
 * Handles spaces, underscores, special characters, and PascalCase
 * or camelCase word boundaries.
 *
 * @param value - The input string.
 * @returns The normalized kebab-case string.
 */
export function toKebabCase(value: string): string {
    return value
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
}

/**
 * Convert a kebab-case string into PascalCase.
 *
 * @param value - The kebab-case input string.
 * @returns The PascalCase string.
 */
export function toPascalCase(value: string): string {
    return value
        .split('-')
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}

/**
 * Convert a kebab-case string into a human-readable title.
 *
 * @param value - The kebab-case input string.
 * @returns A title with each word capitalized and separated by spaces.
 */
export function toTitleCase(value: string): string {
    return value
        .split('-')
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

/**
 * Extract the Tailwind CSS prefix from a CSS entry file.
 *
 * Expects a Tailwind import declaration using the prefix() syntax.
 *
 * @param cssPath - Path to the CSS entry file.
 * @returns The configured Tailwind CSS prefix.
 * @throws Error if the file does not exist or the prefix cannot be found.
 */
export function readTailwindPrefix(cssPath: string): string {
    if (!fs.existsSync(cssPath)) {
        throw new Error(`Tailwind CSS entry not found: ${cssPath}`);
    }

    const css = fs.readFileSync(cssPath, 'utf8');
    const match = css.match(
        /@import\s+["']tailwindcss["']\s+prefix\(\s*([a-zA-Z][\w-]*)\s*\)/
    );

    if (!match) {
        throw new Error(
            `Could not find Tailwind prefix(...) in ${cssPath}. Expected: @import "tailwindcss" prefix(mkl);`
        );
    }

    return match[1];
}

/**
 * Write content to a file, creating its parent directories if necessary.
 *
 * @param filePath - Destination file path.
 * @param content - UTF-8 content to write.
 */
export function writeFile(filePath: string, content: string) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
}

/**
 * Check whether a string represents a CSS custom property name.
 *
 * @param value - The value to validate.
 * @returns True if the trimmed value starts with "--" and contains valid characters.
 */
export function isCssVariable(value: string): boolean {
    return /^--[\w-]+$/.test(value.trim());
}

/**
 * Convert any string into a WordPress-safe ASCII slug.
 *
 * Removes diacritics, converts the result to lowercase, and replaces
 * non-alphanumeric characters with hyphens.
 *
 * Returns an empty string when nothing usable remains
 * (for example, a purely non-Latin name).
 *
 * @param input - The original string.
 * @returns A normalized ASCII slug, or an empty string.
 */
export function slugify(input: string): string {
    return input
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * Generate a non-empty site slug that always starts with a letter.
 *
 * Uses a stable SHA-1 hash as a fallback when the input contains
 * no usable ASCII characters, ensuring different inputs produce
 * different fallback identifiers.
 *
 * @param input - The original site name.
 * @returns A safe slug prefixed with "site-" when necessary.
 */
export function safeSlug(input: string): string {
    const slug = slugify(input);

    if (!slug) {
        const hash = createHash('sha1')
            .update(input)
            .digest('hex')
            .slice(0, 6);

        return `site-${hash}`;
    }

    return /^[a-z]/.test(slug) ? slug : `site-${slug}`;
}

/**
 * Convert a site identifier into a human-readable label.
 *
 * Replaces hyphens and underscores with spaces, normalizes whitespace,
 * and capitalizes the first letter of each word.
 *
 * @param name - The original site identifier.
 * @returns A formatted human-readable label.
 */
export function toLabel(name: string): string {
    return name
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b[a-z]/g, (char) => char.toUpperCase());
}

/**
 * Sanitize a string for safe use in PHP comments and single-quoted strings.
 *
 * Removes PHP comment terminators and replaces line breaks with spaces.
 *
 * @param value - The original string.
 * @returns A sanitized, single-line string.
 */
export function clean(value: string): string {
    return value
        .replace(/\*\//g, '')
        .replace(/[\r\n]+/g, ' ')
        .trim();
}


/**
 * Read the `@control <tag> [key=value ...]` JSDoc tag of a property
 * declaration.
 *
 * Returns the raw tag name and its `key=value` parameters (not
 * validated), or null when the property has no such tag. Only the
 * first line counts, and words that are not `key=value` are treated
 * as description and ignored.
 */
export function readControlTag(
    declaration: Node,
): ControlTagInfo | null {
    if (!Node.isJSDocable(declaration)) return null;

    for (const doc of declaration.getJsDocs()) {
        for (const tag of doc.getTags()) {
            if (tag.getTagName() !== CONTROL_TAG_NAME) continue;

            const [name = '', ...rest] = (tag.getCommentText() ?? '')
                .split(/\r?\n/)[0]
                .trim()
                .split(/\s+/);

            const params: Record<string, string> = {};

            for (const token of rest) {
                const match = /^([A-Za-z]+)=(.+)$/.exec(token);

                if (match) params[match[1]] = match[2];
            }

            return { name, params };
        }
    }

    return null;
}

/**
 * Read the text of a JSDoc tag such as `@label` or `@help`.
 *
 * Returns null when the property has no such tag, and an empty string
 * when the tag has no text. The text runs to the end of the tag, so it
 * may wrap onto several lines; line breaks collapse into single spaces.
 * With `firstLineOnly`, only the first line is used.
 */
export function readTextTag(
    declaration: Node,
    tagName: string,
    firstLineOnly = false,
): string | null {
    if (!Node.isJSDocable(declaration)) return null;

    for (const doc of declaration.getJsDocs()) {
        for (const tag of doc.getTags()) {
            if (tag.getTagName() !== tagName) continue;

            const text = tag.getCommentText() ?? '';

            return (firstLineOnly ? text.split(/\r?\n/)[0] : text)
                .replace(/\s+/g, ' ')
                .trim();
        }
    }

    return null;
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
