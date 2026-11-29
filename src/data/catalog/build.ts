import type { Product, ProductCategory } from '../../types';

type RequiredKeys =
  | 'id'
  | 'name'
  | 'brand'
  | 'category'
  | 'price'
  | 'images'
  | 'imageIsPlaceholder'
  | 'listedAt';

export type ProductInput = Pick<Product, RequiredKeys> &
  Partial<Omit<Product, RequiredKeys>>;

/** Products known only from an image file are dated before the priced legacy items. */
const IMAGE_ONLY_LISTED_AT = '2026-09-15';

/**
 * Builds a catalogue entry with honest defaults. Anything the shop has not
 * confirmed stays ungraded, unconfirmed or untracked until the admin edits it.
 */
export function defineProduct(input: ProductInput): Product {
  return {
    condition: 'ungraded',
    specs: [],
    specsConfirmed: false,
    stockCount: null,
    isPreOrder: false,
    isRare: false,
    ...input,
  };
}

/** A product known only from its image file: no price, no specs. */
export function imageOnly(
  id: string,
  name: string,
  brand: string,
  category: ProductCategory,
  file: string,
): Product {
  return defineProduct({
    id,
    name,
    brand,
    category,
    price: null,
    images: [`/assets/products/${file}`],
    imageIsPlaceholder: false,
    listedAt: IMAGE_ONLY_LISTED_AT,
  });
}