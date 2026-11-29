import { useMemo, useState } from 'react';
import { CATEGORY_LABELS, CATEGORY_OPTIONS, isProductCategory } from '../../lib/categories';
import { CONDITION_LABELS, PRICE_ON_REQUEST, formatNaira } from '../../lib/format';
import { saveProduct } from '../../lib/product-save';
import { getCloudProducts } from '../../lib/storage';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { Product, ProductCategory } from '../../types';
import { ProductEditor } from './ProductEditor';

type CategoryChoice = ProductCategory | 'all';
type EditorState = { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; product: Product };

const LOW_STOCK_LIMIT = 2;

interface InventoryTabProps {
  products: readonly Product[];
}

export function InventoryTab({ products }: InventoryTabProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryChoice>('all');
  const [editor, setEditor] = useState<EditorState>({ mode: 'closed' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // The cache changes whenever the product list does, so recheck then.
  const cloudReady = useMemo(() => getCloudProducts().length > 0, [products]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter((product) => category === 'all' || product.category === category)
      .filter(
        (product) =>
          query.length === 0 ||
          product.name.toLowerCase().includes(query) ||
          product.brand.toLowerCase().includes(query)
      )
      .slice()
      .sort((a, b) => b.listedAt.localeCompare(a.listedAt));
  }, [products, search, category]);

  const adjustStock = async (product: Product, delta: number) => {
    if (product.stockCount === null) return;
    const nextCount = Math.max(0, product.stockCount + delta);
    if (nextCount === product.stockCount) return;

    setBusyId(product.id);
    setError('');
    const result = await saveProduct({ ...product, stockCount: nextCount });
    setBusyId(null);

    if (!result.ok) {
      setError(result.message);
    }
  };

  return (
    <div className="space-y-4">
      {isSupabaseConfigured && !cloudReady && (
        <p className="rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-700">
          The cloud catalogue is empty on this browser, so saves are refused until you push the catalogue from the
          Data and sync tab. Customers see the built-in catalogue until then.
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or brand"
            aria-label="Search products"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none sm:max-w-xs"
          />
          <select
            value={category}
            onChange={(e) => {
              const value = e.target.value;
              if (value === 'all') setCategory('all');
              else if (isProductCategory(value)) setCategory(value);
            }}
            aria-label="Filter by category"
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
          >
            <option value="all">All categories</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 lg:justify-end">
          <span className="text-sm text-neutral-600">
            {visible.length} of {products.length} products
          </span>
          <button
            type="button"
            onClick={() => setEditor({ mode: 'new' })}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Add product
          </button>
        </div>
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-red-700">
        {error}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">
          {products.length === 0 ? 'No products yet.' : 'No products match your search or category.'}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => {
            const image = product.images[0];
            const isBusy = busyId === product.id;
            const isSoldOut = product.stockCount === 0;
            const isLow =
              product.stockCount !== null && product.stockCount > 0 && product.stockCount <= LOW_STOCK_LIMIT;

            return (
              <li key={product.id} className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex gap-3">
                  <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-100 p-1">
                    {image !== undefined && (
                      <img src={image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-neutral-500">
                      {product.brand} | {CATEGORY_LABELS[product.category]}
                    </p>
                    <h3 className="truncate text-sm font-semibold text-neutral-900" title={product.name}>
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-neutral-900">
                      {product.price !== null ? formatNaira(product.price) : PRICE_ON_REQUEST}
                      {product.originalPrice !== undefined && (
                        <span className="ml-2 text-xs text-neutral-500 line-through">
                          {formatNaira(product.originalPrice)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs text-neutral-600">
                  <span className="rounded-md bg-neutral-100 px-2 py-0.5">{CONDITION_LABELS[product.condition]}</span>
                  {product.isPreOrder && <span className="rounded-md bg-neutral-100 px-2 py-0.5">Pre-order</span>}
                  {product.isRare && <span className="rounded-md bg-neutral-100 px-2 py-0.5">Rare find</span>}
                  {!product.specsConfirmed && (
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5">Specs unconfirmed</span>
                  )}
                  {product.imageIsPlaceholder && (
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5">Representative photo</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                  <div className="text-sm">
                    {product.stockCount === null ? (
                      <span className="text-neutral-500">Stock not tracked</span>
                    ) : isSoldOut ? (
                      <span className="font-medium text-red-700">Sold out</span>
                    ) : isLow ? (
                      <span className="font-medium text-neutral-900">Low: {product.stockCount} left</span>
                    ) : (
                      <span className="text-neutral-700">{product.stockCount} in stock</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {product.stockCount !== null && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy || product.stockCount === 0}
                          onClick={() => void adjustStock(product, -1)}
                          aria-label={`Reduce stock of ${product.name}`}
                          className="h-8 w-8 rounded-lg border border-neutral-300 text-sm text-neutral-900 hover:border-neutral-900 disabled:opacity-40"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void adjustStock(product, 1)}
                          aria-label={`Increase stock of ${product.name}`}
                          className="h-8 w-8 rounded-lg border border-neutral-300 text-sm text-neutral-900 hover:border-neutral-900 disabled:opacity-40"
                        >
                          +
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setEditor({ mode: 'edit', product })}
                      className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-900 hover:border-neutral-900 disabled:opacity-40"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editor.mode !== 'closed' && (
        <ProductEditor
          key={editor.mode === 'edit' ? editor.product.id : 'new'}
          product={editor.mode === 'edit' ? editor.product : null}
          onSaved={() => setEditor({ mode: 'closed' })}
          onCancel={() => setEditor({ mode: 'closed' })}
        />
      )}
    </div>
  );
}