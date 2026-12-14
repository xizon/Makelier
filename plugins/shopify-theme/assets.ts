import fs from 'node:fs';
import path from 'node:path';

/**
 * Shopify's `assets/` folder is flat: no sub folders. The built site (dist/)
 * has `assets/`, chunks, images and fonts in folders, so every file is given
 * a flat name, and what refers to it is rewritten:
 *
 *   - HTML: asset tokens, resolved to `{{ 'name' | asset_url }}` in the sections;
 *   - CSS:  `url(...)` becomes the bare file name (the CSS file lives in the
 *           same folder as the files it refers to);
 *   - JS:   module specifiers and asset paths that name a file of the build
 *           ("./chunks/a.js") become "./a.js", next to the script.
 */

/** Entries of dist/ that are not part of the site. */
const SKIPPED = new Set(['html-editor', '.vite', 'manifest.json', 'cross-site-assets.json', '.DS_Store']);

/** Shopify accepts letters, digits, `_`, `-` and `.` in asset names. */
const UNSAFE = /[^A-Za-z0-9_.-]/g;

export interface AssetPlan {
    /** dist-relative path (posix, "assets/a.png") → flat name ("a.png"). */
    files: Map<string, string>;
}

const posix = (value: string): string => value.split(path.sep).join('/');

function walk(dir: string, root: string, top: boolean, out: string[]): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if ((top && SKIPPED.has(entry.name)) || entry.name === '.DS_Store') {
            continue;
        }

        const file = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            walk(file, root, false, out);
        } else if (!(top && entry.name.endsWith('.html'))) {
            out.push(posix(path.relative(root, file)));
        }
    }
}

/** Give every file of dist/ a unique, flat name. */
export function planAssets(distDir: string): AssetPlan {
    const found: string[] = [];

    walk(distDir, distDir, true, found);
    found.sort();

    const files = new Map<string, string>();
    const taken = new Set<string>();

    for (const relative of found) {
        const base = path.posix.basename(relative).replace(UNSAFE, '_');
        let name = base;

        // Same file name in two folders: prefix it with its folder.
        if (taken.has(name)) {
            name = `${path.posix.dirname(relative).replace(/\//g, '--')}--${base}`.replace(UNSAFE, '_');
        }

        for (let n = 2; taken.has(name); n++) {
            name = `${n}-${base}`;
        }

        taken.add(name);
        files.set(relative, name);
    }

    return { files };
}

/** Resolve a URL found in a file of dist/ to a dist-relative path. */
export function resolveInDist(from: string, reference: string): string | null {
    const clean = reference.split(/[?#]/)[0];

    if (!clean || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(clean)) {
        return null;
    }

    const resolved = clean.startsWith('/')
        ? path.posix.normalize(clean.slice(1))
        : path.posix.normalize(path.posix.join(path.posix.dirname(from), clean));

    return resolved.startsWith('..') ? null : resolved;
}

/** Rewrite the `url()`s of a stylesheet to the flat names. */
export function rewriteCss(
    css: string,
    from: string,
    plan: AssetPlan,
    warn: (message: string) => void,
): string {
    return css.replace(
        /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi,
        (match, quote: string, url: string) => {
            const target = resolveInDist(from, url);

            if (!target) {
                return match;
            }

            const flat = plan.files.get(target);

            if (!flat) {
                warn(`${from}: url(${url}) points to a file that is not in dist/.`);

                return match;
            }

            const suffix = /[?#].*$/.exec(url)?.[0] ?? '';

            return `url(${quote}${flat}${suffix}${quote})`;
        },
    );
}

/**
 * Module specifiers and asset paths in a script (`import("./chunks/a.js")`,
 * Vite's preload list, `new URL("./a.png", import.meta.url)`) point to files
 * by folder. Every string that names a file of dist/ is rewritten to the flat
 * name next to the script ("./a.js").
 *
 * Only strings that resolve to a real file of the build are touched; a path
 * that is just text (a label like "assets/main.css") is left alone unless a
 * file of that name exists.
 */
export function rewriteJs(js: string, from: string, plan: AssetPlan): string {
    return js.replace(
        /(["'`])((?:\.{1,2}\/|[\w-]+\/)[\w./-]*\.[a-z0-9]{2,5})\1/gi,
        (match, quote: string, literal: string) => {
            // "assets/a.js" is relative to the site, "./a.js" to this script.
            const target = [resolveInDist(from, literal), resolveInDist('index.html', literal)]
                .find((candidate) => candidate && plan.files.has(candidate));

            return target ? `${quote}./${plan.files.get(target)}${quote}` : match;
        },
    );
}

/** Write the flat `assets/` folder. Returns the number of files. */
export function writeAssets(
    distDir: string,
    assetsDir: string,
    plan: AssetPlan,
    warn: (message: string) => void,
): number {
    fs.mkdirSync(assetsDir, { recursive: true });

    for (const [relative, flat] of plan.files) {
        const source = path.join(distDir, relative);
        const destination = path.join(assetsDir, flat);

        if (relative.endsWith('.css')) {
            fs.writeFileSync(
                destination,
                rewriteCss(fs.readFileSync(source, 'utf8'), relative, plan, warn),
            );
            continue;
        }

        if (/\.m?js$/.test(relative)) {
            fs.writeFileSync(
                destination,
                rewriteJs(fs.readFileSync(source, 'utf8'), relative, plan),
            );
            continue;
        }

        fs.copyFileSync(source, destination);
    }

    return plan.files.size;
}
