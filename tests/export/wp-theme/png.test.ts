
import zlib from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { createSolidPng } from '../../../core/export/wp-theme/png.ts';

describe('createSolidPng', () => {
    const png = createSolidPng(8, 4, [10, 20, 30]);

    it('has the PNG signature and the requested size', () => {
        expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        expect(png.subarray(12, 16).toString('ascii')).toBe('IHDR');
        expect(png.readUInt32BE(16)).toBe(8);
        expect(png.readUInt32BE(20)).toBe(4);
    });

    it('contains pixel data of the right size and color', () => {
        const start = png.indexOf('IDAT') + 4;
        const length = png.readUInt32BE(start - 8);
        const raw = zlib.inflateSync(png.subarray(start, start + length));

        // 4 rows of: filter byte + 8 RGB pixels
        expect(raw.length).toBe(4 * (1 + 8 * 3));
        expect([...raw.subarray(1, 4)]).toEqual([10, 20, 30]);
    });

    it('ends with IEND and has valid chunk CRCs', () => {
        expect(png.subarray(-8, -4).toString('ascii')).toBe('IEND');

        let offset = 8;

        while (offset < png.length) {
            const length = png.readUInt32BE(offset);
            const body = png.subarray(offset + 4, offset + 8 + length);

            expect(zlib.crc32(body)).toBe(png.readUInt32BE(offset + 8 + length));

            offset += 12 + length;
        }
    });
});