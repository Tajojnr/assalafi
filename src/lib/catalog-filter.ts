import type { GpuSeries, Product, ProductCondition } from '../types';

export interface CatalogFilters {
  brands: string[];
  gpuSeries: GpuSeries[];
  conditions: ProductCondition[];
  minPrice: number | null;
  maxPrice: number | null;
  rareOnly: boolean;
}

export const EMPTY_FILTERS: CatalogFilters = {
  brands: [],
  gpuSeries: [],
  conditions: [],
  minPrice: null,
  maxPrice: null,
  rareOnly: false,
};

export const GPU_SERIES_ORDER: readonly GpuSeries[] = ['rtx_40', 'rtx_30', 'rtx_20', 'gtx'];

export const GPU_SERIES_LABELS: Record<GpuSeries, string> = {
  rtx_40: 'RTX 40 Series',
  rtx_30: 'RTX 30 Series',
  rtx_20: 'RTX 20 Series',
  gtx: 'GTX Series',
};

export const CONDITION_ORDER: readonly ProductCondition[] = [
  'new',
  'open_box',
  'used_excellent',
  'used_good',
  'used_fair',
  'ungraded',
];

export interface FacetOption<T extends string> {
  value: T;
  count: number;
}

export function toggleValue<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((existing) => existing !== value)
    : [...values, value];
}

/**
 * Counts how many products carry each facet value. Values that are selected but
 * no longer present are kept at zero, so an active filter can always be undone.
 */
export function buildFacet<T extends string>(
  products: Product[],
  pick: (product: Product) => T | undefined,
  selected: T[],
  order?: readonly T[],
): FacetOption<T>[] {
  const counts = new Map<T, number>();
  products.forEach((product) => {
    const value = pick(product);
    if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
  });
  selected.forEach((value) => {
    if (!counts.has(value)) counts.set(value, 0);
  });

  return Array.from(counts, ([value, count]) => ({ value, count })).sort((a, b) =>
    order
      ? order.indexOf(a.value) - order.indexOf(b.value)
      : a.value.localeCompare(b.value),
  );
}

/** A price range never matches a listing without a price. */
function matchesPrice(product: Product, min: number | null, max: number | null): boolean {
  if (min === null && max === null) return true;
  if (product.price === null) return false;
  return (min === null || product.price >= min) && (max === null || product.price <= max);
}

export function applyFilters(products: Product[], filters: CatalogFilters): Product[] {
  return products.filter(
    (product) =>
      (filters.brands.length === 0 || filters.brands.includes(product.brand)) &&
      (filters.gpuSeries.length === 0 ||
        (product.gpuSeries !== undefined && filters.gpuSeries.includes(product.gpuSeries))) &&
      (filters.conditions.length === 0 || filters.conditions.includes(product.condition)) &&
      (!filters.rareOnly || product.isRare) &&
      matchesPrice(product, filters.minPrice, filters.maxPrice),
  );
}

export function hasPriceFilter(filters: CatalogFilters): boolean {
  return filters.minPrice !== null || filters.maxPrice !== null;
}

export function countActiveFilters(filters: CatalogFilters): number {
  return (
    filters.brands.length +
    filters.gpuSeries.length +
    filters.conditions.length +
    (hasPriceFilter(filters) ? 1 : 0) +
    (filters.rareOnly ? 1 : 0)
  );
}