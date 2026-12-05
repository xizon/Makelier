import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { collectStrings, generatePot } from '../i18n.ts';

import type { ThemeInfo } from '../../../core/utils/types.ts';

const dirs: string[] = [];

function themeWith(files: Record<string, string>): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mkl-pot-'));
    dirs.push(dir);

    for (const [name, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
        fs.writeFileSync(path.join(dir, name), text);
    }

    return dir;
}

afterEach(() => {
    for (const dir of dirs.splice(0)) {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

const info = { title: 'Demo', slug: 'demo', version: '1.0.0' } as ThemeInfo;

describe('collectStrings', () => {
    it('finds strings of this text domain only', () => {
        const dir = themeWith({
            'inc/setup.php': "<?php\n$a = __( 'Blog', 'demo' );\n$b = __( 'Other', 'other' );\n",
            'inc/b.php': "<?php\necho esc_html__( 'Blog', 'demo' ); _e( 'It\\'s', 'demo' );",
        });

        const entries = collectStrings(dir, 'demo');

        expect(entries.map((entry) => entry.msgid)).toEqual(['Blog', "It's"]);
        expect(entries[0].references).toEqual(['inc/b.php:2', 'inc/setup.php:2']);
    });

    it('keeps the translators comment', () => {
        const dir = themeWith({
            'a.php': "<?php\n/* translators: %s: page title. */\n$t = sprintf( __( 'Page: %s', 'demo' ), $x );\n",
        });

        const [entry] = collectStrings(dir, 'demo');

        expect(entry.comment).toBe('%s: page title.');
    });

    it('skips exported site files', () => {
        const dir = themeWith({
            'assets/site/x.php': "<?php __( 'Nope', 'demo' );",
            'a.php': "<?php __( 'Yes', 'demo' );",
        });

        expect(collectStrings(dir, 'demo').map((entry) => entry.msgid)).toEqual(['Yes']);
    });
});

describe('generatePot', () => {
    it('writes a valid header and entries', () => {
        const dir = themeWith({ 'a.php': "<?php __( 'Page: %s', 'demo' );" });
        const pot = generatePot(dir, info);

        expect(pot).toContain('"Content-Type: text/plain; charset=UTF-8\\n"');
        expect(pot).toContain('#, php-format\nmsgid "Page: %s"\nmsgstr ""');
    });
});
