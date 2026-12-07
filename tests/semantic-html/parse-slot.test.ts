import { describe, expect, it } from 'vitest';

import { parseSlot } from '../../core/engines/semantic-html/parse-slot.ts';

describe('parseSlot', () => {
    it('splits the name from key:value arguments', () => {
        expect(parseSlot('posts per:6 page:load-more layout:grid-3')).toEqual({
            name: 'posts',
            args: { per: '6', page: 'load-more', layout: 'grid-3' },
        });
    });

    it('treats a bare word as a flag', () => {
        expect(parseSlot('comments desc').args).toEqual({ desc: true });
    });

    it('splits only on the first colon', () => {
        expect(parseSlot('date format:H:i').args.format).toBe('H:i');
        expect(parseSlot('image ratio:16/9').args.ratio).toBe('16/9');
    });

    it('keeps quoted values together', () => {
        expect(parseSlot('excerpt more:"Read the post" length:20').args)
            .toEqual({ more: 'Read the post', length: '20' });
    });

    it('ignores extra whitespace', () => {
        expect(parseSlot('  title   link:true  ')).toEqual({
            name: 'title',
            args: { link: 'true' },
        });
    });
});
