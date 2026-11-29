#!/usr/bin/env node
// Makelier structure / import checker for AI-generated code.
// Usage (from repo root):  node tools/ai/check-ai.mjs <site|all> [--no-git]
// By default it also inspects `git status` and flags unexpected new files under sites/*/src.
// Exit code 1 if any ERROR is found. Warnings never fail the run.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const arg = process.argv[2];
if (!arg) {
    console.error('Usage: node tools/ai/check-ai.mjs <site|all>');
    process.exit(2);
}

const sitesDir = path.join(root, 'sites');
if (!fs.existsSync(sitesDir)) {
    console.error(`ERROR: ${sitesDir} not found. Run from the repository root.`);
    process.exit(2);
}
const allSites = fs
    .readdirSync(sitesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
const sites = arg === 'all' ? allSites : [arg];

let errors = 0;
let warnings = 0;
const err = (msg) => { errors++; console.log(`ERROR  ${msg}`); };
const warn = (msg) => { warnings++; console.log(`WARN   ${msg}`); };

const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const dirs = (p) => exists(p)
    ? fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name)
    : [];
const rel = (p) => path.relative(root, p);
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Strip // and /* */ comments so mentions inside comments are not flagged.
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

function readJson(p) {
    try { return JSON.parse(read(p)); } catch (e) { err(`${rel(p)} is not valid JSON (${e.message})`); return null; }
}

function declaredDeps(site) {
    const set = new Set();
    for (const p of [path.join(root, 'package.json'), path.join(sitesDir, site, 'package.json')]) {
        if (!exists(p)) continue;
        try {
            const j = JSON.parse(read(p));
            for (const k of ['dependencies', 'devDependencies', 'peerDependencies']) {
                Object.keys(j[k] || {}).forEach((d) => set.add(d));
            }
        } catch { /* reported elsewhere */ }
    }
    return set;
}

function sitePrefix(site) {
    const p = path.join(sitesDir, site, 'src', 'styles', 'tailwind.css');
    if (!exists(p)) { warn(`sites/${site}/src/styles/tailwind.css not found; prefix checks skipped`); return null; }
    const m = read(p).match(/prefix\(\s*([A-Za-z0-9_-]+)\s*\)/);
    return m ? m[1] : '';
}

const IMPORT_RE = /import\s+(?:type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g;

function parseImports(code) {
    const out = [];
    let m;
    IMPORT_RE.lastIndex = 0;
    while ((m = IMPORT_RE.exec(code))) {
        out.push({ clause: (m[1] || '').trim(), source: m[2] || m[3], sideEffect: !m[2] });
    }
    return out;
}

const pkgName = (src) => (src.startsWith('@') ? src.split('/').slice(0, 2).join('/') : src.split('/')[0]);
const BANNED_MODULES = [/^tsx-dom/, /^jsx-dom/, /^react($|\/)/, /^react-dom/, /^preact/, /^vue($|\/)/, /^@gsap\/gsap/];

function checkImports(site, file, code, deps) {
    for (const imp of parseImports(code)) {
        const s = imp.source;
        if (BANNED_MODULES.some((re) => re.test(s))) {
            err(`${rel(file)}: forbidden import '${s}' (no JSX runtime / React / invented packages; mounting is automatic)`);
            continue;
        }
        if (s.startsWith('.') || s.startsWith('@/')) continue;
        if (/^(node:|https?:)/.test(s)) continue;
        const name = pkgName(s);
        if (!deps.has(name)) err(`${rel(file)}: package '${name}' is not declared in sites/${site}/package.json or root package.json`);
    }
    if (/\bimport\s*\{[^}]*\bh\b[^}]*\}/.test(code)) err(`${rel(file)}: imports 'h' (JSX factory); not allowed`);
}

function checkServerSideFile(file, code) {
    const hit = stripComments(code).match(/\b(window|document|localStorage|sessionStorage|navigator)\b/);
    if (hit) err(`${rel(file)}: uses browser API '${hit[1]}' in a server-rendered file; move it to controller.ts`);
    if (/registerComponent|data-component/.test(stripComments(code))) err(`${rel(file)}: hand-written registration/mount code (automatic now)`);
}

const UTILITY_BASE = /^(?:-?(?:flex|grid|block|inline|inline-block|inline-flex|hidden|contents|relative|absolute|fixed|sticky|static|container|truncate|italic|underline|uppercase|lowercase|capitalize|border|rounded|shadow|ring|outline|transition|transform|blur|grow|shrink|visible|invisible)|-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y|w|h|min-w|max-w|min-h|max-h|size|top|bottom|left|right|inset|z|order|col|row|grid-cols|grid-rows|col-span|row-span|text|bg|font|leading|tracking|border|rounded|shadow|opacity|object|overflow|items|justify|self|place|content|aspect|flex|basis|translate|rotate|scale|duration|ease|delay|cursor|select|fill|stroke|from|via|to)-[\w./\[\]%#-]+)$/;

function checkPrefixUsage(file, code, prefix) {
    if (prefix === null) return;
    if (!prefix) return;
    const bad = code.match(new RegExp(`\\b(?:sm|md|lg|xl|2xl|hover|focus|active|group-hover|max-\\[[^\\]]+\\]|min-\\[[^\\]]+\\]):${prefix}:`));
    if (bad) err(`${rel(file)}: variant before prefix ('${bad[0]}'); prefix must come first, e.g. ${prefix}:md:flex`);
    const idRe = /\bid=["']([^"']+)["']/g;
    let m;
    while ((m = idRe.exec(code))) {
        if (!m[1].startsWith(`${prefix}-`)) err(`${rel(file)}: id="${m[1]}" must start with '${prefix}-'`);
    }
    // Tailwind utilities must carry the Site prefix (prefix:flex), not appear bare (flex).
    const clsRe = /\bclass(?:Name)?=["']([^"']+)["']/g;
    const missing = new Set();
    while ((m = clsRe.exec(code))) {
        for (const tok of m[1].split(/\s+/).filter(Boolean)) {
            if (tok.startsWith(`${prefix}:`) || tok.startsWith(`${prefix}-`)) continue;
            if (UTILITY_BASE.test(tok.split(':').pop())) missing.add(tok);
        }
    }
    if (missing.size) {
        const list = [...missing];
        const shown = list.slice(0, 6).join(', ') + (list.length > 6 ? `, ... (+${list.length - 6} more)` : '');
        err(`${rel(file)}: ${missing.size} Tailwind utilit${missing.size > 1 ? 'ies' : 'y'} without the Site prefix: ${shown}. Every utility needs '${prefix}:' (e.g. '${prefix}:grid', '${prefix}:md:grid-cols-3')`);
    }
}

const REACT_ISMS = /\bReact\.|\bComponentProps\b|\bReactNode\b|\bFC<|\b(?:useState|useEffect|useRef|useMemo|useCallback)\s*\(/;
function checkReactisms(file, code) {
    const clean = stripComments(code);
    const hit = clean.match(REACT_ISMS);
    if (hit) err(`${rel(file)}: React API/type '${hit[0].trim()}' is not allowed (plain TSX templates; props use a plain interface)`);
    if (/\bkey=\{/.test(clean)) warn(`${rel(file)}: 'key=' is a React-ism and is not needed in build-time templates`);
}

function checkSiteJson(site) {
    const dir = path.join(sitesDir, site);
    if (!KEBAB.test(site)) err(`${rel(dir)}: site directory name must be kebab-case`);
    const sp = path.join(dir, 'site.json');
    if (!exists(sp)) { err(`${rel(dir)}: missing site.json (create sites with: npm run create:site -- <name> [--prefix <p>])`); return; }
    const j = readJson(sp);
    if (!j) return;
    for (const k of ['name', 'version', 'lang', 'title']) {
        if (!j[k]) err(`${rel(sp)}: missing required field '${k}' (required: name, version, lang, title)`);
    }
    if (j.name && j.name !== site) err(`${rel(sp)}: name '${j.name}' must equal the directory name '${site}'`);
    if ('prefix' in j) warn(`${rel(sp)}: 'prefix' is not a site.json field; the Tailwind prefix lives in src/styles/tailwind.css (prefix(...))`);
    const pp = path.join(dir, 'package.json');
    if (!exists(pp)) warn(`${rel(dir)}: missing package.json`);
    else {
        const pj = readJson(pp);
        if (pj && pj.name !== site) err(`${rel(pp)}: name '${pj.name}' must equal the directory name '${site}'`);
    }
    if (j.template && !exists(path.join(dir, j.template))) {
        err(`${rel(sp)}: template '${j.template}' does not exist. Remove the 'template' field from site.json. Do NOT create site.html (it is user-owned)`);
    }
}

function checkPage(site, name, deps, prefix) {
    const dir = path.join(sitesDir, site, 'src', 'pages', name);
    if (name === 'index') err(`${rel(dir)}: a page must not be named 'index' (use pages/<page-name>/index.tsx)`);
    if (!KEBAB.test(name)) err(`${rel(dir)}: page directory must be kebab-case`);

    for (const f of ['index.tsx', 'style.css', 'manifest.json']) {
        if (!exists(path.join(dir, f))) err(`${rel(dir)}: missing ${f}`);
    }
    for (const f of fs.readdirSync(dir)) {
        if (!['index.tsx', 'style.css', 'manifest.json'].includes(f) && !f.startsWith('.')) {
            warn(`${rel(dir)}: unexpected file '${f}' (a page has exactly index.tsx, style.css, manifest.json)`);
        }
    }

    const mp = path.join(dir, 'manifest.json');
    if (exists(mp)) {
        const m = readJson(mp);
        if (m) {
            if (m.name !== name) err(`${rel(mp)}: name '${m.name}' must equal directory '${name}'`);
            if (m.type !== 'page') err(`${rel(mp)}: type must be "page"`);
            if ('entry' in m) err(`${rel(mp)}: remove the 'entry' field`);
            if (!m.seo || !m.seo.title) warn(`${rel(mp)}: seo.title is required`);
        }
    }

    const ip = path.join(dir, 'index.tsx');
    if (!exists(ip)) return;
    const code = read(ip);
    checkImports(site, ip, stripComments(code), deps);
    checkServerSideFile(ip, code);
    checkPrefixUsage(ip, code, prefix);
    checkReactisms(ip, code);

    if (!/export\s+default\s+(async\s+)?function\s+[A-Z]\w*/.test(code)) err(`${rel(ip)}: needs 'export default function PascalName()'`);
    if (/<\s*(html|head|body)\b/i.test(stripComments(code))) err(`${rel(ip)}: do not render <html>/<head>/<body>`);
    if (!/import\s+['"]@\/styles\/tailwind\.css['"]/.test(code)) err(`${rel(ip)}: missing import '@/styles/tailwind.css'`);
    if (!/import\s+['"]\.\/style\.css['"]/.test(code)) err(`${rel(ip)}: missing import './style.css'`);

    for (const imp of parseImports(stripComments(code))) {
        const s = imp.source;
        const cm = s.match(/^@\/components\/([^/]+)$/);
        const xm = s.match(/^@\/site\/([^/]+)\/components\/([^/]+)$/);
        if (/^@\/site\//.test(s) && !xm && /\/components\//.test(s)) {
            err(`${rel(ip)}: bad cross-site path '${s}' (expected @/site/<site>/components/<dir-name>)`);
        }
        if (xm) {
            if (xm[1] !== site) warn(`${rel(ip)}: cross-site import '${s}'. Allowed only if the user explicitly asked to reuse another site's component`);
            if (!KEBAB.test(xm[2])) err(`${rel(ip)}: '${s}' must end with the kebab-case component directory name`);
        }
        if (cm) {
            if (!KEBAB.test(cm[1])) err(`${rel(ip)}: '${s}' must use the kebab-case directory name`);
            else if (!exists(path.join(sitesDir, site, 'src', 'components', cm[1]))) err(`${rel(ip)}: component '${cm[1]}' does not exist in site '${site}'`);
        }
        if ((cm || xm) && imp.clause.startsWith('{')) err(`${rel(ip)}: '${s}' must be a DEFAULT import (import Name from '...'), not { Name }`);
        if ((cm || xm) && !imp.clause.startsWith('{')) {
            const id = imp.clause.replace(/^\*\s+as\s+/, '').trim();
            if (id && !new RegExp(`<\\s*${id}[\\s/>]`).test(code)) err(`${rel(ip)}: component '${id}' is imported but not used in JSX`);
        }
    }
}

function checkComponent(site, name, deps, prefix) {
    const dir = path.join(sitesDir, site, 'src', 'components', name);
    if (!KEBAB.test(name)) err(`${rel(dir)}: component directory must be kebab-case`);

    for (const f of ['template.tsx', 'index.ts', 'manifest.json', 'examples.md']) {
        if (!exists(path.join(dir, f))) err(`${rel(dir)}: missing ${f}`);
    }
    if (exists(path.join(dir, 'controller.ts')) && !exists(path.join(dir, 'template.tsx'))) {
        err(`${rel(dir)}: has controller.ts but no template.tsx (a component is never just a controller)`);
    }

    const ip = path.join(dir, 'index.ts');
    if (exists(ip)) {
        const lines = read(ip).split('\n').filter((l) => l.trim());
        if (!(lines.length === 1 && /^export \{ Template as default \} from ['"]\.\/template['"];?$/.test(lines[0].trim()))) {
            err(`${rel(ip)}: must be exactly: export { Template as default } from './template';`);
        }
    }

    const mp = path.join(dir, 'manifest.json');
    if (exists(mp)) {
        const m = readJson(mp);
        if (m) {
            if (m.name !== name) err(`${rel(mp)}: name '${m.name}' must equal directory '${name}'`);
            if (m.type !== 'component') err(`${rel(mp)}: type must be "component"`);
            for (const d of Object.keys(m.dependencies || {})) {
                if (!deps.has(d)) err(`${rel(mp)}: dependency '${d}' is not in the Site's package.json`);
            }
        }
    }

    const tp = path.join(dir, 'template.tsx');
    if (exists(tp)) {
        const code = read(tp);
        checkImports(site, tp, stripComments(code), deps);
        checkServerSideFile(tp, code);
        checkPrefixUsage(tp, code, prefix);
        checkReactisms(tp, code);
        if (!/export\s+(function|const)\s+Template\b/.test(code)) err(`${rel(tp)}: must export 'Template' (named export)`);
        if (exists(path.join(dir, 'style.css')) && !/import\s+['"]\.\/style\.css['"]/.test(code)) {
            err(`${rel(tp)}: style.css exists but is not imported (import './style.css')`);
        }
    }

    const cp = path.join(dir, 'controller.ts');
    if (exists(cp)) {
        const code = read(cp);
        const clean = stripComments(code);
        checkImports(site, cp, clean, deps);
        if (!/export\s+(async\s+)?(function|const)\s+mount\b|export\s*\{[^}]*\bmount\b/.test(clean)) err(`${rel(cp)}: must export 'mount'`);
        if (/import\s*\{[^}]*\bmount\b[^}]*\}/.test(clean)) err(`${rel(cp)}: must not import something named 'mount'`);
        if (!/return\s*(\(\s*\)\s*=>|function)/.test(clean)) warn(`${rel(cp)}: mount() does not appear to return a cleanup function`);
        if (/\brequestAnimationFrame|setInterval|setTimeout|addEventListener|ResizeObserver|IntersectionObserver|gsap\./.test(clean)
            && !/removeEventListener|disconnect\(|clearInterval|clearTimeout|cancelAnimationFrame|kill\(|killTweensOf|revert\(/.test(clean)) {
            warn(`${rel(cp)}: creates listeners/timers/tweens but no cleanup calls were found`);
        }
    }

    const ep = path.join(dir, 'examples.md');
    if (exists(ep)) {
        const md = read(ep);
        for (const b of md.matchAll(/```tsx\n([\s\S]*?)```/g)) {
            if (/^\s*(import|export)\s/m.test(b[1]) || /^\s*return[ (]/m.test(b[1]) || /\.\.\./.test(b[1])) {
                err(`${rel(ep)}: a tsx example is not a bare JSX expression (no import/export/return/'...')`);
                break;
            }
        }
        if (!/^## Examples/m.test(md)) err(`${rel(ep)}: missing '## Examples' section`);
        if (!/^## API Reference/m.test(md)) err(`${rel(ep)}: missing '## API Reference' section`);
    }
}


// Stray SPA-style entry files that Makelier never needs (mounting/registration is automatic).
function checkStrayFiles(site) {
    const src = path.join(sitesDir, site, 'src');
    if (!exists(src)) return;
    for (const f of fs.readdirSync(src)) {
        if (/^(main|App|index|app|bootstrap)\.(t|j)sx?$/.test(f)) {
            warn(`${rel(path.join(src, f))}: SPA-style entry file. Makelier has no app entry; delete it unless it already existed in the repo`);
        }
    }
}

// Diff guard: every changed/new file under sites/*/src must be an expected scaffold file.
const ALLOWED = [
    /^sites\/[^/]+\/src\/pages\/[^/]+\/(index\.tsx|style\.css|manifest\.json)$/,
    /^sites\/[^/]+\/src\/components\/[^/]+\/(template\.tsx|controller\.ts|style\.css|index\.ts|manifest\.json|examples\.md)$/,
    /^sites\/[^/]+\/public\//,
];
const TOOLING = /^(tools\/|\.ai\/|\.continue\/|\.clinerules\/|INSTALL\.md$)/;
const GENERATED = /(^|\/)(component-index\.json|page-index\.json|tsconfig\.json|dist\/)/;

function checkGitDiff(selected) {
    let out;
    try {
        out = execFileSync('git', ['status', '--porcelain', '-uall'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
        warn('git not available or not a repository; diff guard skipped');
        return;
    }
    for (const line of out.split('\n').filter(Boolean)) {
        let p = line.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, '');
        if (TOOLING.test(p)) continue;
        const m = p.match(/^sites\/([^/]+)\//);
        if (m && selected.includes(m[1]) && /^sites\/[^/]+\/site\.html$/.test(p) && /^(\?\?|A)/.test(line)) {
            err(`${p}: site.html was newly created. It is user-owned: remove it unless the user asked for it`);
            continue;
        }
        if (m && !selected.includes(m[1])) continue;
        if (GENERATED.test(p)) { warn(`${p}: generated file changed (never edit by hand; rebuild instead)`); continue; }
        if (m && /^sites\/[^/]+\/src\//.test(p)) {
            if (/^sites\/[^/]+\/src\/styles\//.test(p)) { warn(`${p}: Site styles changed; only do this if the user asked`); continue; }
            if (!ALLOWED.some((re) => re.test(p))) err(`${p}: unexpected file (not part of a page or component scaffold). Remove it`);
        } else if (m && /^sites\/[^/]+\/(package\.json|site\.json)$/.test(p)) {
            warn(`${p}: changed; adding dependencies needs the user's approval`);
        } else if (!m) {
            warn(`${p}: outside sites/ (protected: core, build config, root package/tsconfig). Revert unless the user asked`);
        }
    }
}

for (const site of sites) {
    const siteDir = path.join(sitesDir, site);
    if (!exists(siteDir)) { err(`site '${site}' not found (available: ${allSites.join(', ') || 'none'})`); continue; }
    console.log(`== site: ${site}`);
    const deps = declaredDeps(site);
    const prefix = sitePrefix(site);
    checkSiteJson(site);
    checkStrayFiles(site);
    dirs(path.join(siteDir, 'src', 'pages')).forEach((n) => checkPage(site, n, deps, prefix));
    dirs(path.join(siteDir, 'src', 'components')).forEach((n) => checkComponent(site, n, deps, prefix));
}

if (!process.argv.includes('--no-git')) checkGitDiff(sites);

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors > 0 ? 1 : 0);
