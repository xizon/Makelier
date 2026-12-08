
/**
 * Image Optimizer
 *
 * Required dependency: "sharp"
 *
 * Persistent cache:
 * .makelier/cache/image-optimizer/
 * ├── manifest.json
 * └── images/
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

import type {
    ImageOptimizerOptions,
    OptimizationStats,
    ImageCacheEntry,
    ImageCacheManifest
} from '../../utils/types.ts';

import {
    DEFAULT_PREFIX,
} from '../../utils/const.ts';


/**
 * Image optimizer version.
 *
 * Increment this value when the optimization pipeline changes.
 */
const OPTIMIZER_VERSION = 1;

/**
 * Image file extensions to scan.
 */
const SUPPORTED_EXTENSIONS = new Set([
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.avif',
]);

/**
 * Persistent cache directory.
 */
const CACHE_DIR = path.join(
    '.makelier',
    'cache',
    'image-optimizer',
);

const CACHE_IMAGES_DIR = path.join(CACHE_DIR, 'images');
const CACHE_MANIFEST = path.join(CACHE_DIR, 'manifest.json');



/**
 * Recursively collect image files.
 */
async function collectImages(
    directory: string,
): Promise<string[]> {
    const files: string[] = [];

    let entries;

    try {
        entries = await fs.readdir(directory, {
            withFileTypes: true,
        });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            return files;
        }

        throw error;
    }

    for (const entry of entries) {
        const fullPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            files.push(...await collectImages(fullPath));
            continue;
        }

        if (
            entry.isFile() &&
            SUPPORTED_EXTENSIONS.has(
                path.extname(entry.name).toLowerCase(),
            )
        ) {
            files.push(fullPath);
        }
    }

    return files;
}


/**
 * Calculate SHA-256 hash.
 */
async function getFileHash(
    filePath: string,
): Promise<string> {
    const content = await fs.readFile(filePath);

    return crypto
        .createHash('sha256')
        .update(content)
        .digest('hex');
}


/**
 * Load cache manifest.
 */
async function loadManifest(): Promise<ImageCacheManifest> {
    try {
        const content = await fs.readFile(
            CACHE_MANIFEST,
            'utf8',
        );

        const manifest = JSON.parse(content) as ImageCacheManifest;

        if (
            manifest.version !== 1 ||
            typeof manifest.images !== 'object' ||
            manifest.images === null
        ) {
            throw new Error('Invalid image cache manifest.');
        }

        return manifest;

    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            console.warn(
                '[Makelier] Image cache manifest is invalid. Rebuilding cache.',
            );
        }

        return {
            version: 1,
            images: {},
        };
    }
}


/**
 * Save cache manifest.
 */
async function saveManifest(
    manifest: ImageCacheManifest,
): Promise<void> {
    await fs.mkdir(CACHE_DIR, {
        recursive: true,
    });

    const tempPath = `${CACHE_MANIFEST}.${DEFAULT_PREFIX}-tmp`;

    try {
        await fs.writeFile(
            tempPath,
            JSON.stringify(manifest, null, 4),
            'utf8',
        );

        await fs.rename(tempPath, CACHE_MANIFEST);

    } catch (error) {
        await fs.rm(tempPath, { force: true });
        throw error;
    }
}


/**
 * Optimize an image and return its output buffer.
 */
async function compressImage(
    filePath: string,
    quality: number,
    formats: Set<string>,
): Promise<{
    buffer: Buffer;
    format: string;
} | null> {
    const image = sharp(filePath);

    const metadata = await image.metadata();
    const format = String(metadata.format ?? '');

    if (!formats.has(format)) {
        return null;
    }

    // Skip animated images.
    if (metadata.pages && metadata.pages > 1) {
        return null;
    }

    let pipeline = image.withMetadata();

    switch (format) {
        case 'jpeg':
            pipeline = pipeline.jpeg({
                quality,
                mozjpeg: true,
            });
            break;

        case 'png':
            pipeline = pipeline.png({
                compressionLevel: 9,
                adaptiveFiltering: true,
            });
            break;

        case 'webp':
            pipeline = pipeline.webp({
                quality,
            });
            break;

        case 'avif':
            pipeline = pipeline.avif({
                quality,
            });
            break;

        default:
            return null;
    }

    return {
        buffer: await pipeline.toBuffer(),
        format,
    };
}


/**
 * Generate a stable cache filename.
 */
function getCacheFileName(
    relativePath: string,
    hash: string,
    quality: number,
): string {
    const key = crypto
        .createHash('sha256')
        .update(`${relativePath}:${hash}:${quality}:${OPTIMIZER_VERSION}`)
        .digest('hex');

    return `${key}.bin`;
}


/**
 * Optimize a single image.
 */
async function optimizeImage(
    filePath: string,
    distDir: string,
    quality: number,
    formats: Set<string>,
    manifest: ImageCacheManifest,
): Promise<{
    originalSize: number;
    optimizedSize: number;
    cached: boolean;
} | null> {
    const relativePath = path
        .relative(distDir, filePath)
        .split(path.sep)
        .join('/');

    const originalHash = await getFileHash(filePath);
    const originalSize = (await fs.stat(filePath)).size;

    const cachedEntry = manifest.images[relativePath];

    // Check whether an existing optimized image can be reused.
    if (
        cachedEntry &&
        cachedEntry.hash === originalHash &&
        cachedEntry.quality === quality &&
        cachedEntry.optimizerVersion === OPTIMIZER_VERSION
    ) {
        const cachedPath = path.join(
            CACHE_IMAGES_DIR,
            cachedEntry.cacheFile,
        );

        try {
            const cachedBuffer = await fs.readFile(cachedPath);

            await fs.writeFile(filePath, cachedBuffer);

            return {
                originalSize,
                optimizedSize: cachedBuffer.length,
                cached: true,
            };

        } catch {
            // Cache file is missing or invalid. Re-optimize.
        }
    }

    const result = await compressImage(
        filePath,
        quality,
        formats,
    );

    if (result === null) {
        delete manifest.images[relativePath];
        return null;
    }

    // Keep the original when compression does not reduce its size.
    if (result.buffer.length >= originalSize) {
        delete manifest.images[relativePath];

        return null;
    }

    const cacheFile = getCacheFileName(
        relativePath,
        originalHash,
        quality,
    );

    const cachePath = path.join(
        CACHE_IMAGES_DIR,
        cacheFile,
    );

    await fs.mkdir(CACHE_IMAGES_DIR, {
        recursive: true,
    });

    // Save optimized image to persistent cache.
    const tempCachePath = `${cachePath}.${DEFAULT_PREFIX}-tmp`;

    try {
        await fs.writeFile(tempCachePath, result.buffer);
        await fs.rename(tempCachePath, cachePath);
    } catch (error) {
        await fs.rm(tempCachePath, { force: true });
        throw error;
    }

    // Replace original image.
    const tempPath = `${filePath}.${DEFAULT_PREFIX}-tmp`;

    try {
        await fs.writeFile(tempPath, result.buffer);
        await fs.rename(tempPath, filePath);
    } catch (error) {
        await fs.rm(tempPath, { force: true });
        throw error;
    }

    // Update manifest.
    manifest.images[relativePath] = {
        hash: originalHash,
        cacheFile,
        quality,
        format: result.format,
        optimizerVersion: OPTIMIZER_VERSION,
    };

    return {
        originalSize,
        optimizedSize: result.buffer.length,
        cached: false,
    };
}


/**
 * Optimize images inside the build output directory.
 */
export async function optimizeImages(
    distDir: string,
    options: ImageOptimizerOptions,
): Promise<void> {
    const quality = Math.min(
        100,
        Math.max(1, Math.round(options.quality)),
    );

    const formats = new Set(options.formats);

    const absoluteDistDir = path.resolve(distDir);
    const absoluteCacheDir = path.resolve(CACHE_DIR);

    // Prevent accidentally scanning the persistent cache.
    if (
        absoluteDistDir === absoluteCacheDir ||
        absoluteDistDir.startsWith(absoluteCacheDir + path.sep)
    ) {
        throw new Error(
            '[Makelier] Image optimizer cannot use its cache directory as distDir.',
        );
    }

    const files = await collectImages(absoluteDistDir);
    const manifest = await loadManifest();

    const activeFiles = new Set(
        files.map(filePath =>
            path.relative(absoluteDistDir, filePath)
                .split(path.sep)
                .join('/'),
        ),
    );

    const stats: OptimizationStats = {
        processed: 0,
        skipped: 0,
        originalSize: 0,
        optimizedSize: 0,
    };

    let cached = 0;

    for (const filePath of files) {
        try {
            const result = await optimizeImage(
                filePath,
                absoluteDistDir,
                quality,
                formats,
                manifest,
            );

            if (result === null) {
                stats.skipped++;
                continue;
            }

            stats.processed++;
            stats.originalSize += result.originalSize;
            stats.optimizedSize += result.optimizedSize;

            if (result.cached) {
                cached++;
            }

        } catch (error) {
            stats.skipped++;

            console.warn(
                `[Makelier] Image optimization skipped: ${path.relative(absoluteDistDir, filePath)}`,
                error,
            );
        }
    }

    // Remove entries for files that no longer exist.
    for (const relativePath of Object.keys(manifest.images)) {
        if (!activeFiles.has(relativePath)) {
            delete manifest.images[relativePath];
        }
    }

    await saveManifest(manifest);

    const saved = stats.originalSize - stats.optimizedSize;

    const formatSize = (bytes: number) =>
        `${(bytes / 1024).toFixed(1)} KB`;

    console.log(
        `[Makelier] Image optimization: ` +
        `${stats.processed - cached} optimized, ` +
        `${cached} cached, ` +
        `${stats.skipped} skipped, ` +
        `${formatSize(saved)} saved.`,
    );
}
