/**
 * Save a text file.
 *
 * Chromium browsers: the native "Save as" dialog (File System Access API),
 * so the file can be placed next to the page's `assets/` folder.
 * Other browsers: a normal download.
 */

export interface SaveTarget {
    write: (content: string) => Promise<void>;
}

type SaveFilePicker = (options: {
    suggestedName: string;
    types: {
        description: string;
        accept: Record<string, string[]>;
    }[];
}) => Promise<{
    createWritable: () => Promise<{
        write: (data: Blob | string) => Promise<void>;
        close: () => Promise<void>;
    }>;
}>;

/**
 * Ask where to save. Must be called straight from the click handler,
 * because browsers require a user gesture for the dialog.
 *
 * Resolves with null when the user cancels.
 */
export async function pickSaveTarget(
    suggestedName: string,
): Promise<SaveTarget | null> {
    const picker = (window as Window & {
        showSaveFilePicker?: SaveFilePicker;
    }).showSaveFilePicker;

    if (picker) {
        try {
            const handle = await picker({
                suggestedName,
                types: [{
                    description: 'HTML file',
                    accept: { 'text/html': ['.html'] },
                }],
            });

            return {
                async write(content) {
                    const writable = await handle.createWritable();

                    await writable.write(
                        new Blob([content], { type: 'text/html' }),
                    );
                    await writable.close();
                },
            };
        } catch (error) {
            if ((error as DOMException).name === 'AbortError') {
                return null;
            }

            // Fall through to a normal download.
        }
    }

    return {
        async write(content) {
            const url = URL.createObjectURL(
                new Blob([content], { type: 'text/html' }),
            );

            const link = document.createElement('a');

            link.href = url;
            link.download = suggestedName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
    };
}
