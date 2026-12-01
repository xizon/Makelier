/**
 * Media upload for a static Editor (there is no server to receive files).
 *
 * Two modes:
 * - Embedded (default): the file becomes a data URI stored in the attribute.
 *   Works everywhere and needs no setup, but makes the saved HTML larger.
 * - Assets folder (Chromium): the user grants access to the site's `dist/`
 *   folder once; uploads are written to `dist/assets/uploads/` and the
 *   attribute gets a normal relative path (`./assets/uploads/photo.jpg`).
 *
 * Note: `dist/` is cleared by the normal build, so copy uploads into the
 * site's source (for example `public/`) if they must survive a rebuild.
 */

const UPLOAD_DIR = ['assets', 'uploads'];

/** Largest file that is embedded as a data URI. */
const MAX_EMBED_BYTES = 1.5 * 1024 * 1024;

type DirectoryPicker = (options?: {
    mode?: 'read' | 'readwrite';
}) => Promise<FileSystemDirectoryHandle>;

let distFolder: FileSystemDirectoryHandle | null = null;

export function isFolderAccessSupported(): boolean {
    return typeof (window as Window & {
        showDirectoryPicker?: DirectoryPicker;
    }).showDirectoryPicker === 'function';
}

export function getConnectedFolderName(): string | null {
    return distFolder ? distFolder.name || 'dist' : null;
}

/**
 * Ask for the site's `dist/` folder. Must run straight from a click.
 * Resolves with null when the user cancels.
 */
export async function connectAssetsFolder(): Promise<string | null> {
    const picker = (window as Window & {
        showDirectoryPicker?: DirectoryPicker;
    }).showDirectoryPicker;

    if (!picker) {
        throw new Error(
            'This browser cannot write to folders. '
            + 'Uploads are embedded in the page instead.',
        );
    }

    let handle: FileSystemDirectoryHandle;

    try {
        handle = await picker({ mode: 'readwrite' });
    } catch (error) {
        if ((error as DOMException).name === 'AbortError') {
            return null;
        }

        throw error;
    }

    // The Editor lives in dist/html-editor/, so that is how a wrong
    // folder is detected.
    try {
        await handle.getDirectoryHandle('html-editor');
    } catch {
        throw new Error(
            `"${handle.name}" is not the site's dist folder `
            + '(html-editor/ not found inside).',
        );
    }

    distFolder = handle;

    return handle.name || 'dist';
}

function toSafeName(name: string): string {
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot).toLowerCase() : '';

    const safeBase = base
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'file';

    return `${safeBase}${extension.replace(/[^a-z0-9.]/g, '')}`;
}

async function fileExists(
    directory: FileSystemDirectoryHandle,
    name: string,
): Promise<boolean> {
    try {
        await directory.getFileHandle(name);

        return true;
    } catch {
        return false;
    }
}

function readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(
            reader.error ?? new Error('Failed to read the file.'),
        );

        reader.readAsDataURL(file);
    });
}

export interface StoredUpload {
    /** Value to store in the attribute. */
    value: string;

    /** True when the file was written to the assets folder. */
    written: boolean;
}

export async function storeUpload(file: File): Promise<StoredUpload> {
    if (distFolder) {
        let directory = distFolder;

        for (const part of UPLOAD_DIR) {
            directory = await directory.getDirectoryHandle(part, {
                create: true,
            });
        }

        const safe = toSafeName(file.name);
        const dot = safe.lastIndexOf('.');
        const base = dot > 0 ? safe.slice(0, dot) : safe;
        const extension = dot > 0 ? safe.slice(dot) : '';

        let name = safe;
        let counter = 1;

        while (await fileExists(directory, name)) {
            name = `${base}-${counter++}${extension}`;
        }

        const handle = await directory.getFileHandle(name, {
            create: true,
        });

        const writable = await handle.createWritable();

        await writable.write(file);
        await writable.close();

        return {
            value: `./${UPLOAD_DIR.join('/')}/${name}`,
            written: true,
        };
    }

    if (file.size > MAX_EMBED_BYTES) {
        throw new Error(
            `The file is ${(file.size / 1024 / 1024).toFixed(1)} MB: too `
            + 'large to embed. Connect the assets folder (toolbar) to '
            + 'upload it as a file instead.',
        );
    }

    return {
        value: await readAsDataUrl(file),
        written: false,
    };
}
