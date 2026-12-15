import { describe, expect, it } from 'vitest';

import {
    compileSemanticHtml,
    matchRoute,
    shopifyTarget,
    wpTarget,
} from '../../core/engines/semantic-html/index.ts';

function compile(page: string, html: string, warnings: string[] = []) {
    const route = matchRoute(page, shopifyTarget.routes)!;

    return compileSemanticHtml(html, {
        target: shopifyTarget,
        route,
        source: `pages/${page}`,
        onWarning: (message) => warnings.push(message),
    });
}

describe('shopify routes', () => {
    it('maps pages to templates, sections and snippets', () => {
        const match = (name: string) => matchRoute(name, shopifyTarget.routes)!;

        // The home page is fixed (templates/index.json): no folder of pages/ maps to it.
        expect(match('index')).toBeNull();
        expect(match('product')).toMatchObject({ template: 'templates/product.json', name: 'product' });
        expect(match('page-about')).toMatchObject({ template: 'templates/page.about.json', name: 'page.about' });
        expect(match('parts-header')).toMatchObject({ template: 'sections/header.liquid', kind: 'section', name: 'header' });
        expect(match('snippets-icon')).toMatchObject({ template: 'snippets/icon.liquid', kind: 'snippet' });
        expect(match('about')).toBeNull();
    });

    it('leaves the WordPress routes alone', () => {
        expect(matchRoute('single', wpTarget.routes)).toMatchObject({ template: 'templates/single.html', kind: 'template' });
    });
});

describe('shopify static markup', () => {
    it('keeps plain html and escapes Liquid syntax', () => {
        const { markup } = compile('page', '<h2>Hi</h2><script>const a = {{x}}; const b = "{%";</script>'
            + '<p data-slot="title"></p>');

        expect(markup).toContain('<h2>Hi</h2>');
        expect(markup).toContain(`{{ '{{' }}x}}`);
        expect(markup).toContain(`{{ '{%' }}`);
        expect(markup).not.toMatch(/\{\{x\}\}/);
    });

    it('has no automatic header and footer', () => {
        const { markup } = compile('page', '<main><h1 data-slot="title"></h1></main>');

        expect(markup).not.toContain('render');
    });
});

describe('shopify fields', () => {
    it('prints the title of the template object', () => {
        expect(compile('product', '<h1 class="t" data-slot="title"></h1>').markup)
            .toContain('<h1 class="t">{{ product.title | escape }}</h1>');
        expect(compile('page', '<h1 data-slot="title"></h1>').markup)
            .toContain('{{ page.title | escape }}');
        expect(compile('search', '<h1 data-slot="title"></h1>').markup)
            .toContain('{{ page_title | escape }}');
    });

    it('prints the image with image_tag', () => {
        const { markup } = compile('article', '<img class="hero" id="top" data-slot="image width:700">');

        expect(markup).toContain('{%- if article.image -%}');
        expect(markup).toContain(
            `{{ article.image | image_url: width: 700 | image_tag: loading: 'lazy', class: 'hero', id: 'top' }}`,
        );
        expect(markup).not.toContain('data-slot');
    });

    it('rejects an image on a template without one', () => {
        expect(() => compile('page', '<img data-slot="image">')).toThrow(/no image/);
    });

    it('formats date, author and tags of an article', () => {
        const { markup } = compile('article',
            '<time data-slot="date format:short"></time><span data-slot="author"></span><p data-slot="terms"></p>');

        expect(markup).toContain(`{{ article.published_at | date: '%b %-d' }}`);
        expect(markup).toContain('{{ article.author | escape }}');
        expect(markup).toContain('for tag in article.tags');
    });

    it('wraps content in its own element', () => {
        expect(compile('article', '<div class="prose" data-slot="content"></div>').markup)
            .toContain('<div class="prose">{{ article.content }}</div>');
    });
});

describe('shopify loops', () => {
    const blog = `
        <section class="list" data-slot="posts per:6">
            <article class="card" data-slot="post">
                <h3><a data-slot="permalink"><span data-slot="title"></span></a></h3>
                <p data-slot="excerpt length:20"></p>
            </article>
            <article class="card" data-slot="post"><h3>dup</h3></article>
        </section>
        <nav class="pager" data-slot="pagination"></nav>`;

    it('paginates the articles of the blog template and repeats one item', () => {
        const { markup } = compile('blog', blog);

        expect(markup).toContain('{%- paginate blog.articles by 6 -%}');
        expect(markup).toContain('{%- endpaginate -%}');
        expect(markup).toContain('{%- for article in blog.articles -%}');
        expect(markup).toContain('<a href="{{ article.url }}">');
        expect(markup).toContain('{{ article.title | escape }}');
        expect(markup).toContain('truncatewords: 20');
        expect(markup).toContain('paginate.next.url');
        expect(markup).not.toContain('dup');

        // The pager lives inside the paginate block.
        expect(markup.indexOf('paginate.pages')).toBeGreaterThan(markup.indexOf('paginate blog'));
        expect(markup.indexOf('paginate.pages')).toBeLessThan(markup.indexOf('endpaginate'));
    });

    it('lists the latest articles of a blog on any template, without pagination', () => {
        const { markup } = compile('page-about',
            '<div data-slot="posts blog:news per:3"><article data-slot="post"><h3 data-slot="title"></h3></article></div>');

        expect(markup).toContain(`{%- for article in blogs['news'].articles limit: 3 -%}`);
        expect(markup).not.toContain('paginate blogs');
    });

    it('needs a blog on templates that have no article list', () => {
        expect(() => compile('page-about', '<div data-slot="posts"><article data-slot="post"></article></div>'))
            .toThrow(/blog:<handle>/);
    });

    it('uses result as the item of the search template', () => {
        const { markup } = compile('search',
            '<ul data-slot="posts"><li data-slot="post"><a data-slot="permalink">x</a></li></ul>');

        expect(markup).toContain('{%- for result in search.results -%}');
    });

    it('limits per to what Shopify allows', () => {
        expect(() => compile('blog',
            '<div data-slot="posts per:80"><article data-slot="post"></article></div>')).toThrow(/between 1 and 50/);
    });

    it('shows a message when the search finds nothing', () => {
        const { markup } = compile('search', '<p data-slot="no-results">Nothing</p>');

        expect(markup).toContain('search.performed and search.results_count == 0');
    });
});

describe('shopify frame', () => {
    it('renders a store menu with the classes of the page', () => {
        const { markup } = compile('parts-header',
            '<nav class="menu" data-slot="nav menu:main-menu"><ul class="menu-list"><li class="menu-item"><a class="menu-link" href="#">x</a></li></ul></nav>');

        expect(markup).toContain(`for link in linklists['main-menu'].links`);
        expect(markup).toContain('<ul class="menu-list">');
        expect(markup).toContain('class="menu-item{% if link.active %} is-active{% endif %}"');
        expect(markup).toContain('for child in link.links');
    });

    it('points the search form to the store search', () => {
        const { markup } = compile('parts-header',
            '<form data-slot="search-form"><input type="search" name="s" placeholder="Search"></form>');

        expect(markup).toContain('action="{{ routes.search_url }}"');
        expect(markup).toContain('name="q"');
        expect(markup).not.toContain('name="s"');
    });

    it('has cart and account slots that WordPress does not have', () => {
        const { markup } = compile('parts-header',
            '<a class="c" data-slot="cart-link"><span data-slot="cart-count hideEmpty"></span></a><a data-slot="account-link">Sign in</a>');

        expect(markup).toContain('href="{{ routes.cart_url }}"');
        expect(markup).toContain('{{ cart.item_count }}');
        expect(markup).toContain('routes.account_login_url');
        expect(markup).toContain('>Sign in</a>');
        expect(Object.keys(wpTarget.slots)).not.toContain('cart-count');
    });

    it('reports the logo so the exporter can add the setting', () => {
        const { reports } = compile('parts-header', '<a data-slot="logo"></a>');

        expect(reports.usesLogo).toBe(true);
    });

    it('suggests the closest slot for a typo', () => {
        expect(() => compile('page', '<p data-slot="tittle"></p>')).toThrow(/Did you mean "title"/);
    });
});
