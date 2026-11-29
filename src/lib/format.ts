import type { Product, ProductCondition } from '../types';

const nairaNumber = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

export const PRICE_ON_REQUEST = 'Price on request';

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  new: 'New',
  open_box: 'Open box',
  used_excellent: 'Used, excellent',
  used_good: 'Used, good',
  used_fair: 'Used, fair',
  ungraded: 'Not yet graded',
};

export function formatNaira(amount: number): string {
  return `\u20A6${nairaNumber.format(amount)}`;
}

/** Formats a product price, or the honest label when no price is set. */
export function formatPrice(price: number | null): string {
  return price === null ? PRICE_ON_REQUEST : formatNaira(price);
}

export function isPriced(product: Product): product is Product & { price: number } {
  return product.price !== null;
}

/**
 * Whole-number percentage off, derived from price and originalPrice.
 * Returns null when there is no genuine reduction to show.
 */
export function getDiscountPercent(product: Product): number | null {
  const { price, originalPrice } = product;
  if (price === null || originalPrice === undefined || originalPrice <= price) {
    return null;
  }
  return Math.round((1 - price / originalPrice) * 100);
}

/** Case-insensitive lookup of one row in the item specifics table. */
export function getSpec(product: Product, label: string): string | undefined {
  const wanted = label.toLowerCase();
  return product.specs.find((row) => row.label.toLowerCase() === wanted)?.value;
}

/** Stock wording. Never shows counts, so it cannot read as scarcity pressure. */
export function getAvailabilityLabel(product: Product): string {
  if (product.stockCount === null) return 'Check availability';
  if (product.stockCount === 0) return 'Sold out';
  return 'In stock';
}

/** Only priced, unsold products can go into the cart. */
export function canAddToCart(product: Product): boolean {
  return isPriced(product) && product.stockCount !== 0;
}