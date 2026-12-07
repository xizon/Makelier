import { describe, expect, it, vi } from 'vitest';

import {
    compileSemanticHtml,
    hasSlots,
    matchRoute,
    wpTarget,
} from '../../core/engines/semantic-html/index.ts';

function compile(page: string, html: string, options: { autoParts?: boolean } = {}) {
    const route = matchRoute(page, wpTarget.routes)!;

    return compileSemanticHtml(html, {
        target: wpTarget,
        route,
        source: `pages/${page}`,
        onWarning: () => undefined,
        ...options,
    });
}

const ARCHIVE = `
<main data-slot="archive">
  <section class="archive-list" data-slot="posts per:12">
    <article class="card" data-slot="post">
      <a data-slot="permalink"><img data-slot="image" alt="" src="a.jpg"></a>
      <h3 data-slot="title">One</h3>
      <div data-slot="excerpt">Text</div>
      <div class="meta">
        <span data-slot="date format:Y-m-d">2026-12-22</span>
        <span data-slot="author avatar:false">David</span>
        <span data-slot="terms taxonomy:category"><a href="#">Life</a></span>
      </div>
    </article>
    <article class="card" data-slot="post"><h3 data-slot="title">Two</h3></article>
    <article class="card" data-slot="post"><h3 data-slot="title">Three</h3></article>
  </section>
  <div data-slot="pagination type:numeric"><ul><li>1</li></ul></div>
</main>`;

describe('archive page', () => {
    const { markup, reports } = compile('archive', ARCHIVE);

    it('keeps only the first item of a loop', () => {
        expect(markup.match(/wp:post-title/g)).toHaveLength(1);
        expect(markup).not.toContain('Two');
    });

    it('maps the fields of the item', () => {
        expect(markup).toContain('<!-- wp:post-featured-image {"isLink":true} /-->');
        expect(markup).toContain('<!-- wp:post-title {"level":3,"isLink":false} /-->');
        expect(markup).toContain('<!-- wp:post-excerpt /-->');
        expect(markup).toContain('<!-- wp:post-date {"format":"Y-m-d"} /-->');
        expect(markup).toContain('"showAvatar":false');
        expect(markup).toContain('<!-- wp:post-terms {"term":"category"} /-->');
    });

    it('keeps tags and classes of the elements around the slots', () => {
        expect(markup).toContain('<article class="wp-block-group card">');
        expect(markup).toContain('<div class="wp-block-group meta">');
        expect(markup).toContain('<section class="wp-block-group archive-list">');
        expect(markup).toContain('<main class="wp-block-group">');
    });

    it('wraps a pagination that is outside of the posts element in the same query', () => {
        const query = markup.indexOf('<!-- wp:query ');
        const section = markup.indexOf('archive-list');
        const pagination = markup.indexOf('<!-- wp:query-pagination -->');
        const end = markup.indexOf('<!-- /wp:query -->');

        expect(query).toBeGreaterThan(-1);
        expect(query).toBeLessThan(section);
        expect(section).toBeLessThan(pagination);
        expect(pagination).toBeLessThan(end);
        expect(markup).toContain('<!-- wp:query-pagination-numbers /-->');
        expect(markup).not.toContain('wp:query-pagination-previous');
    });

    it('inherits the main query on an archive and reports the count', () => {
        expect(markup).toContain('"inherit":true');
        expect(reports.mainQueryPerPage).toBe(12);
    });

    it('wraps the template in the header and footer parts', () => {
        expect(markup.startsWith('<!-- wp:template-part {"slug":"header"')).toBe(true);
        expect(markup.trimEnd().endsWith('"tagName":"div"} /-->')).toBe(true);
        expect(markup).toContain('"slug":"footer"');
    });
});

describe('posts', () => {
    it('merges the tag and classes into the query when nothing is outside it', () => {
        const { markup } = compile('single', `
            <section class="blog" data-slot="posts per:6 orderBy:title sortOrder:asc layout:grid-3 inherit:false">
              <article data-slot="post"><h3 data-slot="title">x</h3></article>
            </section>`);

        expect(markup).toContain('"tagName":"section","className":"blog"');
        expect(markup).toContain('<section class="wp-block-query blog">');
        expect(markup).toContain('"perPage":6');
        expect(markup).toContain('"orderBy":"title"');
        expect(markup).toContain('"order":"asc"');
        expect(markup).toContain('"inherit":false');
        expect(markup).toContain('<!-- wp:post-template {"layout":{"type":"grid","columnCount":3}} -->');
    });

    it('does not inherit on a single template', () => {
        const { markup } = compile('single', '<div data-slot="posts"><article data-slot="post"><h3 data-slot="title">x</h3></article></div>');

        expect(markup).toContain('"inherit":false');
    });

    it('dissolves a list that only wraps the item (post-template renders its own)', () => {
        const { markup } = compile('single', `
            <div data-slot="posts inherit:false">
              <ul class="list"><li data-slot="post"><span data-slot="title">x</span></li></ul>
            </div>`);

        expect(markup).toContain('<!-- wp:post-template {"className":"list"} -->');
        expect(markup).not.toContain('<ul');
    });

    it('builds the pagination from page:', () => {
        const { markup } = compile('archive', `
            <div data-slot="posts page:both"><article data-slot="post"><span data-slot="title">x</span></article></div>`);

        expect(markup).toContain('<!-- wp:query-pagination-previous /-->');
        expect(markup).toContain('<!-- wp:query-pagination-numbers /-->');
        expect(markup).toContain('<!-- wp:query-pagination-next /-->');
    });

    it('lets a standalone pagination win over page:', () => {
        const warn = vi.fn();
        const route = matchRoute('archive', wpTarget.routes)!;

        const { markup } = compileSemanticHtml(`
            <div data-slot="posts page:both"><article data-slot="post"><span data-slot="title">x</span></article></div>
            <nav data-slot="pagination type:prev-next"></nav>`, {
            target: wpTarget,
            route,
            source: 'pages/archive',
            onWarning: warn,
        });

        expect(markup.match(/<!-- wp:query-pagination -->/g)).toHaveLength(1);
        expect(markup).not.toContain('wp:query-pagination-numbers');
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"page:" on "posts" is ignored'));
    });

    it('binds a pagination to the loop named by for:', () => {
        const { markup } = compile('archive', `
            <div data-slot="posts id:a"><article data-slot="post"><span data-slot="title">a</span></article></div>
            <div data-slot="posts id:b"><article data-slot="post"><span data-slot="title">b</span></article></div>
            <div data-slot="pagination for:a"></div>`);

        // Only the first query reaches over to the pagination.
        expect(markup.match(/<!-- wp:query /g)).toHaveLength(2);
        expect(markup.match(/"queryId":0/g)).toHaveLength(1);
        expect(markup.match(/"queryId":1/g)).toHaveLength(1);
    });
});

describe('single page', () => {
    const { markup } = compile('single', `
        <main>
          <div data-slot="comments per:6 page:numbers order:date desc">
            <ul>
              <li>
                <span data-slot="author avatar:false">Ani</span>
                <span data-slot="date format:Y-m-d">2026-12-22</span>
                <span data-slot="comment-content">text</span>
                <span data-slot="comment-form"><form>x</form></span>
              </li>
            </ul>
          </div>
          <div data-slot="prev-post">Previous: <a data-slot="prev-post-title">t</a></div>
          <div data-slot="next-post">Next</div>
        </main>`);

    it('uses the comment blocks inside the comment item', () => {
        expect(markup).toContain('<!-- wp:comment-template -->');
        expect(markup).toContain('<!-- wp:comment-author-name {"isLink":false} /-->');
        expect(markup).toContain('<!-- wp:comment-date {"format":"Y-m-d","isLink":true} /-->');
        expect(markup).toContain('<!-- wp:comment-content /-->');
        expect(markup).not.toContain('<ul');
    });

    it('moves the form out of the comment item, after the comments', () => {
        expect(markup.indexOf('wp:comment-template -->'))
            .toBeLessThan(markup.indexOf('<!-- wp:post-comments-form /-->'));

        const template = markup.slice(
            markup.indexOf('<!-- wp:comment-template -->'),
            markup.indexOf('<!-- /wp:comment-template -->'),
        );

        expect(template).not.toContain('post-comments-form');
        expect(markup).toContain('<!-- wp:comments-pagination-numbers /-->');
    });

    it('turns prev-post / next-post into navigation links', () => {
        expect(markup).toContain(
            '<!-- wp:post-navigation-link {"type":"previous","label":"Previous:","showTitle":true,"linkLabel":false} /-->',
        );
        expect(markup).toContain(
            '<!-- wp:post-navigation-link {"type":"next","label":"Next","showTitle":false,"linkLabel":false} /-->',
        );
    });
});

describe('static markup and parts', () => {
    it('keeps a page without slots as Custom HTML', () => {
        const { markup } = compile('404', '<main><h1>Not found</h1></main>');

        expect(markup).toContain('<!-- wp:html -->\n<main><h1>Not found</h1></main>\n<!-- /wp:html -->');
    });

    it('does not wrap a part in header / footer parts', () => {
        const { markup } = compile('parts-footer', '<footer>&copy; 2026</footer>');

        expect(markup).not.toContain('template-part');
        expect(markup).toContain('<footer>© 2026</footer>');
    });

    it('lets the page place parts itself with the part slot', () => {
        const { markup } = compile('single', '<div data-slot="part name:header"></div><main>x</main>');

        expect(markup.match(/wp:template-part/g)).toHaveLength(1);
    });

    it('skips the automatic parts when asked', () => {
        const { markup } = compile('single', '<main>x</main>', { autoParts: false });

        expect(markup).not.toContain('template-part');
    });

    it('splits tags that are not groups (ul, nav) around the blocks', () => {
        const { markup } = compile('single', '<nav class="menu"><div data-slot="site-title">x</div></nav>', { autoParts: false });

        expect(markup).toContain('<!-- wp:html -->\n<nav class="menu">\n<!-- /wp:html -->');
        expect(markup).toContain('<!-- wp:html -->\n</nav>\n<!-- /wp:html -->');
    });

    it('removes the editor markers', () => {
        const { markup } = compile('404', '<main data-block-id="x-001"><p>a</p></main>');

        expect(markup).not.toContain('data-block-id');
    });
});

describe('errors', () => {
    it('throws for an unknown slot, with a suggestion, and prints it in red', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('single', '<span data-slot="commnet-form"></span>'))
            .toThrow(/Unknown slot "commnet-form".*Did you mean "comment-form"/s);

        expect(error.mock.calls[0][0]).toContain('\u001b[31m');

        error.mockRestore();
    });

    it('lists every problem at once', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('single', '<i data-slot="nope"></i><b data-slot="title wrong:1"></b>'))
            .toThrow(/2 slot problem/);

        error.mockRestore();
    });

    it('rejects a value outside the allowed ones (load-more does not exist in WordPress)', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('archive', '<div data-slot="posts page:load-more"><article data-slot="post"></article></div>'))
            .toThrow(/not valid.*numbers/s);

        error.mockRestore();
    });

    it('rejects a slot in the wrong place', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('single', '<span data-slot="comment-content">x</span>'))
            .toThrow(/only valid inside: comment/);

        expect(() => compile('single', '<span data-slot="prev-post-title">x</span>'))
            .toThrow(/belongs inside/);

        error.mockRestore();
    });

    it('rejects a posts slot without an item', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('single', '<div data-slot="posts"><p>x</p></div>'))
            .toThrow(/needs the element that repeats/);

        error.mockRestore();
    });

    it('rejects a pagination without a loop', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => compile('archive', '<div data-slot="pagination"></div>'))
            .toThrow(/needs a "posts"/);

        error.mockRestore();
    });
});

describe('block attribute escaping', () => {
    it('escapes characters that would end the comment', () => {
        const { markup } = compile('single', '<div data-slot="excerpt more:\'a --> b\'"></div>', { autoParts: false });

        expect(markup).toContain('a \\u002d\\u002d\\u003e b');
        expect(markup).not.toMatch(/wp:post-excerpt[^/]*-->.*b/s);
    });
});

describe('hasSlots', () => {
    it('detects data-slot', () => {
        expect(hasSlots('<p data-slot="title">x</p>')).toBe(true);
        expect(hasSlots('<p>x</p>')).toBe(false);
    });
});
