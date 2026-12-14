/**
 * Loops that exist only in a store: products, collections, cart lines,
 * customer orders. Built like `posts` (see ../slots/loops.ts).
 */

import { text } from '../liquid.ts';
import { defineLoop, itemOf } from '../slots/loops.ts';

export const products = defineLoop('product', ['li', 'article', 'div'], { collection: text() });
export const product = itemOf('product', 'products');

export const collections = defineLoop('collection', ['li', 'article', 'div']);
export const collection = itemOf('collection', 'collections');

export const cartItems = defineLoop('cart-item', ['tr', 'li', 'article']);
export const cartItem = itemOf('cart-item', 'cart-items');

export const orders = defineLoop('order', ['tr', 'li', 'article']);
export const order = itemOf('order', 'orders');

export const orderItems = defineLoop('order-item', ['tr', 'li', 'article']);
export const orderItem = itemOf('order-item', 'order-items');
