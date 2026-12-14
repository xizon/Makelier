/**
 * Slots that exist only on Shopify, one file per area:
 *
 *   site.ts        cart link / count, account link, localization, search suggestions
 *   loops.ts       products, collections, cart-items, orders, order-items
 *   product.ts     price, variants, add to cart, gallery
 *   collection.ts  filters, sorting, product count
 *   cart.ts        cart form, totals, note, checkout, line fields
 *   customers.ts   login / register / account / order forms and fields
 *
 * The shared vocabulary (names other targets have too) stays in `../slots/`.
 */

import type { SlotDefinition } from '../../../../../utils/types.ts';

import { cartForm, cartNote, cartTotal, checkoutButton, lineTotal, remove, updateCart, variantTitle } from './cart.ts';
import { filters, productCount, sortBy } from './collection.ts';

import {
    customerEmail,
    customerField,
    customerForm,
    customerLink,
    formErrors,
    formSuccess,
    logoutLink,
    orderAddress,
    orderShipping,
    orderStatus,
    orderSubtotal,
    orderTotal,
} from './customers.ts';

import {
    cartItem,
    cartItems,
    collection,
    collections,
    order,
    orderItem,
    orderItems,
    orders,
    product,
    products,
} from './loops.ts';

import {
    addToCart,
    availability,
    badge,
    buyButtons,
    comparePrice,
    gallery,
    price,
    productForm,
    quantity,
    sku,
    variantPicker,
    vendor,
} from './product.ts';

import { accountLink, cartCount, cartLink, localization, passwordMessage, searchSuggest, storeLink } from './site.ts';

export const shopifySlots: Record<string, SlotDefinition> = {
    // Site
    'cart-count': cartCount,
    'cart-link': cartLink,
    'account-link': accountLink,
    'localization': localization,
    'search-suggest': searchSuggest,
    'password-message': passwordMessage,
    'store-link': storeLink,

    // Loops
    products,
    product,
    collections,
    collection,
    'cart-items': cartItems,
    'cart-item': cartItem,
    orders,
    order,
    'order-items': orderItems,
    'order-item': orderItem,

    // Product
    price,
    'compare-price': comparePrice,
    badge,
    vendor,
    sku,
    availability,
    gallery,
    'product-form': productForm,
    'variant-picker': variantPicker,
    quantity,
    'add-to-cart': addToCart,
    'buy-buttons': buyButtons,

    // Collection / search
    filters,
    'sort-by': sortBy,
    'product-count': productCount,

    // Cart
    'cart-form': cartForm,
    'cart-total': cartTotal,
    'cart-note': cartNote,
    'update-cart': updateCart,
    'checkout-button': checkoutButton,
    remove,
    'line-total': lineTotal,
    'variant-title': variantTitle,

    // Customer account
    'customer-form': customerForm,
    'customer-field': customerField,
    'form-errors': formErrors,
    'form-success': formSuccess,
    'logout-link': logoutLink,
    'customer-email': customerEmail,
    'customer-link': customerLink,
    'order-total': orderTotal,
    'order-subtotal': orderSubtotal,
    'order-shipping': orderShipping,
    'order-status': orderStatus,
    'order-address': orderAddress,
};
