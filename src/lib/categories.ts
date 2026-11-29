import type { ProductCategory } from '../types';

export const CATEGORY_LABELS: Readonly<Record<ProductCategory, string>> = {
  gaming_laptops: 'Gaming laptops',
  laptops: 'Laptops',
  iphones: 'iPhones',
  samsung: 'Samsung phones',
  gaming_phones: 'Gaming phones',
  consoles_vr: 'Consoles and VR',
  mice: 'Mice',
  headsets: 'Headsets',
  earbuds: 'Earbuds',
  laptop_stands: 'Laptop stands',
  coolers: 'Coolers',
  workspace: 'Workspace',
  power: 'Power',
  setups: 'Setups'
};

/** Display order for tabs, selects and filters. */
export const CATEGORY_ORDER: readonly ProductCategory[] = [
  'gaming_laptops',
  'laptops',
  'iphones',
  'samsung',
  'gaming_phones',
  'consoles_vr',
  'mice',
  'headsets',
  'earbuds',
  'laptop_stands',
  'coolers',
  'workspace',
  'power',
  'setups'
];

export interface CategoryOption {
  id: ProductCategory;
  label: string;
}

export const CATEGORY_OPTIONS: readonly CategoryOption[] = CATEGORY_ORDER.map((id) => ({
  id,
  label: CATEGORY_LABELS[id]
}));

/** Narrows a raw string (for example a select value) to a real category. */
export function isProductCategory(value: string): value is ProductCategory {
  return Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, value);
}