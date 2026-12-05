import { useRef, useState } from 'preact/hooks';

import {
    getConnectedFolderName,
    storeUpload,
} from '../utils/upload.ts';

interface MediaUploadProps {
    accept: 'image/*' | 'video/*';
    onUploaded: (value: string) => void;
}

/**
 * Upload button for image / video attributes.
 */
function MediaUpload({
    accept,
    onUploaded,
}: MediaUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const folder = getConnectedFolderName();

    async function handleFile(file: File) {
        setBusy(true);
        setError('');

        try {
            const stored = await storeUpload(file);

            onUploaded(stored.value);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Upload failed.',
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div class="ed-upload">
            <button
                type="button"
                class="ed-upload-button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
            >
                {busy ? 'Uploading…' : 'Upload'}
            </button>

            <span class="ed-upload-hint">
                {folder
                    ? `Saved to ${folder}/assets/uploads/`
                    : 'Embedded in the page'}
            </span>

            <input
                ref={inputRef}
                type="file"
                accept={accept}
                hidden
                onChange={(event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];

                    // Allow choosing the same file again.
                    input.value = '';

                    if (file) {
                        void handleFile(file);
                    }
                }}
            />

            {error && (
                <p class="ed-upload-error">{error}</p>
            )}
        </div>
    );
}

export default MediaUpload;
