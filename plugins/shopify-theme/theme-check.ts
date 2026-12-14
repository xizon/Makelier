/**
 * Run Shopify's `theme check` on an exported theme, when the checker is
 * installed (`npm i -D @shopify/theme-check-node`). Without it, the same
 * check is `shopify theme check --path <theme>` with the Shopify CLI.
 */

export interface ThemeOffense {
    check: string;
    severity: 'error' | 'warning' | 'info';
    message: string;
    file: string;
    line: number;
}

export interface ThemeCheckResult {
    available: boolean;
    offenses: ThemeOffense[];
}

const SEVERITY = ['error', 'warning', 'info'] as const;

export async function runThemeCheck(themeDir: string): Promise<ThemeCheckResult> {
    let themeCheck: { themeCheckRun: (root: string) => Promise<{ offenses: any[] }> };

    try {
        // A string the bundler cannot resolve early: the package is optional.
        const name = '@shopify/theme-check-node';

        themeCheck = await import(name);
    } catch {
        return { available: false, offenses: [] };
    }

    const { offenses } = await themeCheck.themeCheckRun(themeDir);

    return {
        available: true,
        offenses: offenses.map((offense) => ({
            check: offense.check,
            severity: SEVERITY[offense.severity] ?? 'info',
            message: offense.message,
            file: String(offense.uri).replace(/^file:\/\//, '').split(themeDir).pop()?.replace(/^\//, '') ?? '',
            line: (offense.start?.line ?? 0) + 1,
        })),
    };
}

/** Print the result; returns true when there is no error. */
export function reportThemeCheck(result: ThemeCheckResult): boolean {
    if (!result.available) {
        console.log(
            '[Makelier] theme check skipped: @shopify/theme-check-node is not installed. '
            + 'Install it (npm i -D @shopify/theme-check-node) or run: shopify theme check --path <theme>',
        );

        return true;
    }

    if (result.offenses.length === 0) {
        console.log('[Makelier] theme check: no offenses.');

        return true;
    }

    for (const offense of result.offenses) {
        console.log(`[Makelier] theme check ${offense.severity} ${offense.check}: ${offense.file}:${offense.line} ${offense.message}`);
    }

    return !result.offenses.some((offense) => offense.severity === 'error');
}
