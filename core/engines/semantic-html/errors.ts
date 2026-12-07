/**
 * Slot errors.
 *
 * A slot that cannot be compiled stops the export: a template with a
 * silently dropped slot would be a broken theme. Messages are printed in
 * red so they are easy to find in a long build log.
 */

const RED = '\u001b[31m';
const YELLOW = '\u001b[33m';
const RESET = '\u001b[0m';

export class SlotError extends Error {
    constructor(
        message: string,
        public readonly source?: string,
    ) {
        super(source ? `${message} (in ${source})` : message);
        this.name = 'SlotError';
    }
}

/** Print an error in red. */
export function printSlotError(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);

    console.error(`${RED}[Makelier] ${message}${RESET}`);
}

/** Print a warning in yellow. */
export function printSlotWarning(message: string): void {
    console.warn(`${YELLOW}[Makelier] ${message}${RESET}`);
}

/** Closest known name, for "did you mean ...?". */
export function suggest(name: string, known: string[]): string | null {
    let best: string | null = null;
    let bestDistance = 3;

    for (const candidate of known) {
        const distance = levenshtein(name, candidate);

        if (distance < bestDistance) {
            best = candidate;
            bestDistance = distance;
        }
    }

    return best;
}

function levenshtein(a: string, b: string): number {
    const row = Array.from({ length: b.length + 1 }, (_, index) => index);

    for (let i = 1; i <= a.length; i++) {
        let previous = row[0];
        row[0] = i;

        for (let j = 1; j <= b.length; j++) {
            const current = row[j];

            row[j] = Math.min(
                row[j] + 1,
                row[j - 1] + 1,
                previous + (a[i - 1] === b[j - 1] ? 0 : 1),
            );

            previous = current;
        }
    }

    return row[b.length];
}
