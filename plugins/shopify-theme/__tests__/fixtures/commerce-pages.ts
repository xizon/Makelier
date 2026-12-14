/** Markup that uses every store slot; used to check the whole export with Shopify's theme check. */
export const COMMERCE_PAGES: Array<[string, string]> = [
    ['parts-header', `<header><a data-slot="logo"></a><nav data-slot="nav"><ul><li><a href="#">x</a></li></ul></nav><form class="s" data-slot="search-form"><input type="search" name="s"><div class="sug" data-slot="search-suggest limit:4"></div></form><div class="loc" data-slot="localization"></div><a data-slot="account-link">Log in</a><a data-slot="cart-link">Cart <span data-slot="cart-count"></span></a></header>`],
    ['parts-footer', `<footer><p data-slot="site-title"></p></footer>`],
    ['product', `<main><div data-slot="gallery width:800"><img class="g" src="x"></div><h1 data-slot="title"></h1><span class="badge" data-slot="badge">Sale</span><span class="b2" data-slot="badge type:sold-out">Gone</span>
   <p><span class="p" data-slot="price"></span> <s class="c" data-slot="compare-price"></s></p><p data-slot="vendor"></p><p data-slot="sku"></p><p data-slot="availability in:Yes out:No"></p><div data-slot="content"></div>
   <form class="buy" id="pf" data-slot="product-form"><select data-slot="variant-picker price"></select><input class="q" data-slot="quantity"><button class="add" data-slot="add-to-cart soldout:Sold-out">Add to cart</button><div data-slot="buy-buttons"></div></form></main>`],
    ['collection', `<main><h1 data-slot="title"></h1><p data-slot="product-count"></p><div data-slot="content"></div>
   <form class="f" data-slot="filters apply:Filter"></form><form class="sort" data-slot="sort-by"></form>
   <ul class="grid" data-slot="products per:8"><li class="card" data-slot="product"><a data-slot="permalink"><img data-slot="image width:400"><h3 data-slot="title"></h3></a><span data-slot="badge type:sold-out">Sold out</span><span data-slot="price from"></span><s data-slot="compare-price"></s></li></ul>
   <nav data-slot="pagination"></nav><p data-slot="no-results">Empty</p></main>`],
    ['list-collections', `<ul data-slot="collections per:12"><li data-slot="collection"><a data-slot="permalink"><img data-slot="image"><h3 data-slot="title"></h3></a></li></ul><nav data-slot="pagination"></nav>`],
    ['cart', `<main><h1>Cart</h1><p data-slot="no-results">Empty</p>
   <form class="cart" data-slot="cart-form"><table><tbody data-slot="cart-items"><tr data-slot="cart-item"><td><img data-slot="image width:120"></td><td><a data-slot="permalink"><span data-slot="title"></span></a><span data-slot="variant-title"></span></td><td data-slot="price"></td><td><input data-slot="quantity"></td><td data-slot="line-total"></td><td><a data-slot="remove">Remove</a></td></tr></tbody></table>
   <textarea data-slot="cart-note"></textarea><p>Total <span data-slot="cart-total"></span></p><button data-slot="update-cart">Update</button><button data-slot="checkout-button">Check out</button></form></main>`],
    ['index', `<section><div data-slot="products collection:frontpage per:4"><article data-slot="product"><h3 data-slot="title"></h3><span data-slot="price"></span></article></div></section>`],
    ['customers-login', `<main><h1>Log in</h1><form class="login" data-slot="customer-form type:login"><div data-slot="form-errors"></div><input data-slot="customer-field name:email"><input data-slot="customer-field name:password"><button type="submit">Sign in</button></form>
    <form id="recover" data-slot="customer-form type:recover"><div data-slot="form-success">Sent</div><input data-slot="customer-field name:recover-email"><button>Reset</button></form></main>`],
    ['customers-register', `<form data-slot="customer-form type:register"><div data-slot="form-errors"></div><input data-slot="customer-field name:first-name"><input data-slot="customer-field name:last-name"><input data-slot="customer-field name:email"><input data-slot="customer-field name:new-password"><button>Create</button></form>`],
    ['customers-reset-password', `<form data-slot="customer-form type:reset"><input data-slot="customer-field name:new-password"><input data-slot="customer-field name:password-confirmation"><button>Save</button></form>`],
    ['customers-account', `<main><h1>Hello <span data-slot="title"></span></h1><p data-slot="customer-email"></p><a data-slot="logout-link">Out</a><p data-slot="no-results">No orders</p>
   <table><tbody data-slot="orders per:10"><tr data-slot="order"><td><a data-slot="permalink"><span data-slot="title"></span></a></td><td data-slot="date"></td><td data-slot="order-status"></td><td data-slot="order-total"></td></tr></tbody></table><nav data-slot="pagination"></nav></main>`],
    ['customers-order', `<main><h1 data-slot="title"></h1><time data-slot="date"></time><p data-slot="order-status"></p>
   <table><tbody data-slot="order-items"><tr data-slot="order-item"><td data-slot="title"></td><td data-slot="variant-title"></td><td data-slot="quantity"></td><td data-slot="line-total"></td></tr></tbody></table>
   <p data-slot="order-subtotal"></p><p data-slot="order-shipping"></p><p data-slot="order-total"></p><div data-slot="order-address"></div><div data-slot="order-address type:billing"></div></main>`],
];
