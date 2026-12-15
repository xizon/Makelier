import { describe, expect, it } from 'vitest';

import {
    compileSemanticHtml,
    matchRoute,
    shopifyTarget,
    wpTarget,
} from '../../core/engines/semantic-html/index.ts';

function compile(page: string, html: string) {
    return compileSemanticHtml(html, {
        target: shopifyTarget,
        route: matchRoute(page, shopifyTarget.routes)!,
        source: `pages/${page}`,
        onWarning: () => undefined,
    });
}

const out = (page: string, html: string) => compile(page, html).markup;

describe('product', () => {
    it('prints price, compare price and badges from the selected variant', () => {
        const markup = out('product',
            '<span class="p" data-slot="price"></span><s data-slot="compare-price"></s>'
            + '<b data-slot="badge">Sale</b><b data-slot="badge type:sold-out">Gone</b>');

        expect(markup).toContain('<span class="p" data-mkl-price>{{ product.selected_or_first_available_variant.price | money }}</span>');
        expect(markup).toContain('data-mkl-compare{% unless product.selected_or_first_available_variant.compare_at_price >');
        expect(markup).toContain('{%- if product.selected_or_first_available_variant.compare_at_price >');
        expect(markup).toContain('{%- unless product.selected_or_first_available_variant.available -%}');
    });

    it('turns the product form into Shopify\'s form with its attributes', () => {
        const { markup, reports } = compile('product',
            '<form class="buy" id="pf" data-slot="product-form"><select data-slot="variant-picker price"></select>'
            + '<input class="q" data-slot="quantity"><button class="add" data-slot="add-to-cart soldout:Sold-out">Buy now</button>'
            + '<div data-slot="buy-buttons"></div></form>');

        expect(markup).toContain(`{%- form 'product', product, class: 'buy', id: 'pf' -%}`);
        expect(markup).toContain('{%- endform -%}');
        expect(markup).toContain('<select name="id" data-mkl-variant-select>');
        expect(markup).toContain('{{ variant.title | escape }} – {{ variant.price | money }}');
        expect(markup).toContain('<input class="q" type="number" name="quantity" value="1" min="1"');
        expect(markup).toContain('type="submit" name="add"');
        expect(markup).toContain('data-label="Buy now" data-soldout="Sold out"');
        expect(markup).toContain('{{ form | payment_button }}');
        expect(reports.usesVariants).toBe(true);

        // The picker says which variant to add, so no hidden field is added.
        expect(markup.match(/name="id"/g)).toHaveLength(2); // the select, and the hidden field for single-variant products
    });

    it('adds the variant id itself when the form has no picker', () => {
        const markup = out('product', '<form data-slot="product-form"><button data-slot="add-to-cart">Add</button></form>');

        expect(markup).toContain('<input type="hidden" name="id" value="{{ product.selected_or_first_available_variant.id }}">');
    });

    it('lists the images of the product', () => {
        expect(out('product', '<div data-slot="gallery width:800"><img class="g"></div>'))
            .toContain(`{{ image | image_url: width: 800 | image_tag: loading: 'lazy', class: 'g' }}`);
    });

    it('rejects product slots outside a product', () => {
        expect(() => out('page', '<span data-slot="price"></span>')).toThrow(/needs a product/);
        expect(() => out('blog', '<form data-slot="product-form"></form>')).toThrow(/needs a product/);
    });
});

describe('collection', () => {
    const grid = `<ul class="grid" data-slot="products per:8"><li class="card" data-slot="product">
        <a data-slot="permalink"><img data-slot="image width:400"><h3 data-slot="title"></h3></a>
        <b data-slot="badge type:sold-out">Sold out</b><span data-slot="price from"></span><s data-slot="compare-price"></s></li></ul>
        <nav data-slot="pagination"></nav>`;

    it('paginates the products of the collection', () => {
        const markup = out('collection', grid);

        expect(markup).toContain('{%- paginate collection.products by 8 -%}');
        expect(markup).toContain('{%- for product in collection.products -%}');
        expect(markup).toContain('<a href="{{ product.url }}">');
        expect(markup).toContain('{{ product.featured_image | image_url: width: 400');
        expect(markup).toContain('{%- unless product.available -%}');
        expect(markup).toContain('{%- if product.price_varies -%}From');
        expect(markup).toContain('{{ product.price | money }}');
        expect(markup).toContain('{%- if product.compare_at_price > product.price -%}');
        expect(markup.indexOf('paginate.pages')).toBeLessThan(markup.indexOf('endpaginate'));
    });

    it('shows products of another collection on any page, in a fixed list', () => {
        const markup = out('page-about', '<div data-slot="products collection:frontpage per:4"><article data-slot="product"><h3 data-slot="title"></h3></article></div>');

        expect(markup).toContain(`{%- for product in collections['frontpage'].products limit: 4 -%}`);
        expect(markup).not.toContain('paginate');
    });

    it('does not paginate a fixed list', () => {
        expect(() => out('page-about',
            '<div data-slot="products collection:x"><article data-slot="product"></article></div><nav data-slot="pagination"></nav>'))
            .toThrow(/fixed list/);
    });

    it('needs a collection to list products', () => {
        expect(() => out('page-about', '<div data-slot="products"><article data-slot="product"></article></div>'))
            .toThrow(/collection:<handle>/);
    });

    it('has filters, sorting and a count for collection and search', () => {
        const collection = out('collection',
            '<form data-slot="filters apply:Filter"></form><form data-slot="sort-by"></form><p data-slot="product-count"></p>');

        expect(collection).toContain('{%- if collection.filters.size > 0 -%}');
        expect(collection).toContain('name="{{ value.param_name }}"');
        expect(collection).toContain('name="{{ filter.min_value.param_name }}"');
        expect(collection).toContain('>Filter</button>');
        expect(collection).toContain('for option in collection.sort_options');
        expect(collection).toContain('{{ collection.products_count }}');

        const search = out('search', '<form data-slot="filters"></form><p data-slot="product-count"></p>');

        expect(search).toContain('action="{{ routes.search_url }}"');
        expect(search).toContain('{{ search.results_count }}');
        expect(() => out('page', '<form data-slot="filters"></form>')).toThrow(/"collection" or "search"/);
    });

    it('lists collections on the list-collections template', () => {
        const markup = out('list-collections',
            '<ul data-slot="collections per:12"><li data-slot="collection"><a data-slot="permalink"><h3 data-slot="title"></h3></a></li></ul><nav data-slot="pagination"></nav>');

        expect(markup).toContain('{%- paginate collections by 12 -%}');
        expect(markup).toContain('{%- for collection in collections -%}');
        expect(markup).toContain('{{ collection.title | escape }}');
        expect(() => out('blog', '<ul data-slot="collections"><li data-slot="collection"></li></ul>')).toThrow(/list-collections/);
    });
});

describe('cart', () => {
    const cart = `<p data-slot="no-results">Empty</p>
        <form class="cart" data-slot="cart-form"><table><tbody data-slot="cart-items"><tr data-slot="cart-item">
        <td><img data-slot="image width:120"></td><td><a data-slot="permalink"><span data-slot="title"></span></a><i data-slot="variant-title"></i></td>
        <td data-slot="price"></td><td><input data-slot="quantity"></td><td data-slot="line-total"></td><td><a data-slot="remove">Remove</a></td></tr></tbody></table>
        <textarea data-slot="cart-note"></textarea><b data-slot="cart-total"></b>
        <button data-slot="update-cart">Update</button><button data-slot="checkout-button">Check out</button></form>`;

    it('builds the cart form, lines and totals', () => {
        const markup = out('cart', cart);

        expect(markup).toContain('{%- if cart.item_count == 0 -%}');
        expect(markup).toContain('<form class="cart" action="{{ routes.cart_url }}" method="post" novalidate>');
        expect(markup).toContain('{%- for line in cart.items -%}');
        expect(markup).toContain('{{ line.image | image_url: width: 120');
        expect(markup).toContain('<a href="{{ line.url }}">');
        expect(markup).toContain('{{ line.product.title | escape }}');
        expect(markup).toContain('{%- unless line.product.has_only_default_variant -%}');
        expect(markup).toContain('{{ line.final_price | money }}');
        expect(markup).toContain('name="updates[]" value="{{ line.quantity }}"');
        expect(markup).toContain('{{ line.final_line_price | money }}');
        expect(markup).toContain('href="{{ line.url_to_remove }}"');
        expect(markup).toContain('<textarea name="note">{{ cart.note | escape }}</textarea>');
        expect(markup).toContain('{{ cart.total_price | money }}');
        expect(markup).toContain('type="submit" name="update"');
        expect(markup).toContain('type="submit" name="checkout"');
        expect(markup).not.toContain('paginate');
    });

    it('keeps the cart slots on the cart', () => {
        expect(() => out('page', '<ul data-slot="cart-items"><li data-slot="cart-item"></li></ul>')).toThrow(/"cart" template/);
        expect(() => out('cart', '<a data-slot="remove">x</a>')).toThrow(/repeated item/);
        expect(() => out('page', '<form data-slot="cart-form"></form>')).toThrow(/"cart" template/);
    });
});

describe('customer account', () => {
    it('maps the templates to templates/customers/', () => {
        const match = (name: string) => matchRoute(name, shopifyTarget.routes)!;

        expect(match('customers-login')).toMatchObject({ template: 'templates/customers/login.json', name: 'customers/login' });
        expect(match('customers-reset-password').template).toBe('templates/customers/reset_password.json');
        expect(match('customers-activate-account').template).toBe('templates/customers/activate_account.json');
        expect(matchRoute('customers/login', wpTarget.routes)).toBeNull();
    });

    it('builds the login and recover forms with the field names Shopify expects', () => {
        const markup = out('customers-login',
            '<form class="login" data-slot="customer-form type:login"><div data-slot="form-errors"></div>'
            + '<input class="in" data-slot="customer-field name:email"><input data-slot="customer-field name:password"></form>'
            + '<form data-slot="customer-form type:recover"><div data-slot="form-success">Sent</div><input data-slot="customer-field name:recover-email"></form>');

        expect(markup).toContain(`{%- form 'customer_login', class: 'login' -%}`);
        expect(markup).toContain(`{%- form 'recover_customer_password' -%}`);
        expect(markup).toContain('{{ form.errors | default_errors }}');
        expect(markup).toContain('<input class="in" type="email" name="customer[email]" value="{{ form.email | escape }}" autocomplete="email">');
        expect(markup).toContain('type="password" name="customer[password]"');
        expect(markup).toContain('<input type="email" name="email"');
        expect(markup).toContain('{%- if form.posted_successfully? -%}');
    });

    it('needs a form type and a field name', () => {
        expect(() => out('customers-login', '<form data-slot="customer-form"></form>')).toThrow(/needs a type/);
        expect(() => out('customers-login', '<input data-slot="customer-field">')).toThrow(/needs a name/);
    });

    it('lists orders on the account and the lines of one order', () => {
        const account = out('customers-account',
            '<h1 data-slot="title"></h1><p data-slot="customer-email"></p><a data-slot="logout-link">Out</a>'
            + '<table><tbody data-slot="orders per:5"><tr data-slot="order"><td><a data-slot="permalink"><span data-slot="title"></span></a></td>'
            + '<td data-slot="date"></td><td data-slot="order-status"></td><td data-slot="order-total"></td></tr></tbody></table><nav data-slot="pagination"></nav>');

        expect(account).toContain('{{ customer.name | escape }}');
        expect(account).toContain('{%- paginate customer.orders by 5 -%}');
        expect(account).toContain('{%- for order in customer.orders -%}');
        expect(account).toContain('<a href="{{ order.customer_url }}">');
        expect(account).toContain('{{ order.name | escape }}');
        expect(account).toContain(`{{ order.created_at | date: '%B %-d, %Y' }}`);
        expect(account).toContain('{{ order.financial_status_label }} · {{ order.fulfillment_status_label }}');
        expect(account).toContain('{{ order.total_price | money }}');
        expect(account).toContain('href="{{ routes.account_logout_url }}"');

        const order = out('customers-order',
            '<h1 data-slot="title"></h1><table><tbody data-slot="order-items"><tr data-slot="order-item"><td data-slot="title"></td>'
            + '<td data-slot="quantity"></td><td data-slot="line-total"></td></tr></tbody></table>'
            + '<p data-slot="order-subtotal"></p><p data-slot="order-shipping"></p><p data-slot="order-total"></p><div data-slot="order-address type:billing"></div>');

        expect(order).toContain('{%- for line in order.line_items -%}');
        expect(order).toContain('{{ line.product.title | escape }}');
        expect(order).toContain('<td>{{ line.quantity }}</td>'); // shown, not an input
        expect(order).toContain('{{ order.subtotal_price | money }}');
        expect(order).toContain('{{ order.billing_address | format_address }}');
    });

    it('keeps order slots on orders', () => {
        expect(() => out('product', '<p data-slot="order-total"></p>')).toThrow(/needs an order/);
        expect(() => out('customers-login', '<ul data-slot="orders"><li data-slot="order"></li></ul>')).toThrow(/customers-account/);
    });
});

describe('site extras', () => {
    it('builds the localization form for countries and languages', () => {
        const markup = out('parts-header', '<div class="loc" data-slot="localization"></div>');

        expect(markup).toContain('localization.available_countries.size > 1 or localization.available_languages.size > 1');
        expect(markup).toContain(`{%- form 'localization', id: localization_form_id, class: 'loc' -%}`);
        expect(markup).toContain('name="country_code"');
        expect(markup).toContain('name="language_code"');

        const countries = out('parts-header', '<div data-slot="localization type:country"></div>');

        expect(countries).toContain('country_code');
        expect(countries).not.toContain('language_code');
    });

    it('marks the place of the search suggestions and reports it', () => {
        const { markup, reports } = compile('parts-header', '<form data-slot="search-form"><input name="s"><div class="sug" data-slot="search-suggest limit:3"></div></form>');

        expect(markup).toContain('data-mkl-suggest data-limit="3" data-url="{{ routes.predictive_search_url }}" hidden');
        expect(reports.usesPredictiveSearch).toBe(true);
    });
});

describe('links to the store', () => {
    it('uses the routes of the store, so a language prefix is kept', () => {
        const markup = out('cart',
            '<a class="b" data-slot="store-link type:products">Keep shopping</a><a data-slot="store-link type:home"></a><a data-slot="customer-link type:register">Join</a>');

        expect(markup).toContain('<a class="b" href="{{ routes.all_products_collection_url }}">Keep shopping</a>');
        expect(markup).toContain('href="{{ routes.root_url }}">Home</a>');
        expect(markup).toContain('href="{{ routes.account_register_url }}">Join</a>');
    });

    it('has the password page slots', () => {
        const markup = out('password',
            '<p data-slot="password-message"></p><form data-slot="customer-form type:storefront"><input data-slot="customer-field name:storefront-password"></form>');

        expect(markup).toContain('{{ shop.password_message }}');
        expect(markup).toContain(`{%- form 'storefront_password' -%}`);
        expect(markup).toContain('type="password" name="password"');
    });
});

describe('vocabulary', () => {
    it('keeps store slots out of the WordPress target', () => {
        for (const name of ['products', 'cart-items', 'price', 'product-form', 'customer-form', 'localization']) {
            expect(Object.keys(shopifyTarget.slots)).toContain(name);
            expect(Object.keys(wpTarget.slots)).not.toContain(name);
        }
    });
});
