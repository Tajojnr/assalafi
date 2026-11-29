import type { CartItem, Product } from '../types';
import { canAddToCart } from './format';

/** Cap used when stock is not tracked yet; availability is confirmed with the shop. */
const UNTRACKED_STOCK_LIMIT = 5;

export const getMaxQuantity = (product: Product): number =>
  product.stockCount ?? UNTRACKED_STOCK_LIMIT;

/** Moves a line by `delta`, never above the available stock; a line at zero is removed. */
export const changeQuantity = (
  items: CartItem[],
  productId: string,
  delta: number,
): CartItem[] =>
  items
    .map((item) =>
      item.product.id === productId
        ? {
            ...item,
            quantity: Math.min(item.quantity + delta, getMaxQuantity(item.product)),
          }
        : item,
    )
    .filter((item) => item.quantity > 0);

/** Adds one unit. Unpriced and sold-out listings are never added. */
export const addToCart = (items: CartItem[], product: Product): CartItem[] => {
  if (!canAddToCart(product)) return items;
  const isInCart = items.some((item) => item.product.id === product.id);
  return isInCart
    ? changeQuantity(items, product.id, 1)
    : [...items, { product, quantity: 1 }];
};

export const removeFromCart = (items: CartItem[], productId: string): CartItem[] =>
  items.filter((item) => item.product.id !== productId);

export const getCartCount = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + item.quantity, 0);

export const getCartTotal = (items: CartItem[]): number =>
  items.reduce((sum, item) => sum + (item.product.price ?? 0) * item.quantity, 0);