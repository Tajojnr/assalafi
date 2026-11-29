import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { CATALOG } from '../../data/catalog';
import { CATEGORY_OPTIONS, isProductCategory } from '../../lib/categories';
import { CONDITION_LABELS } from '../../lib/format';
import { newProductId, removeProduct, saveProduct } from '../../lib/product-save';
import type { GpuSeries, Product, ProductCategory, ProductCondition, ProductSpec } from '../../types';
import { ImageUploader } from './ImageUploader';

const CONDITION_ORDER: readonly ProductCondition[] = [
  'new',
  'open_box',
  'used_excellent',
  'used_good',
  'used_fair',
  'ungraded'
];

const GPU_LABELS: Readonly<Record<GpuSeries, string>> = {
  rtx_40: 'RTX 40 series',
  rtx_30: 'RTX 30 series',
  rtx_20: 'RTX 20 series',
  gtx: 'GTX'
};

const GPU_ORDER: readonly GpuSeries[] = ['rtx_40', 'rtx_30', 'rtx_20', 'gtx'];

function isCondition(value: string): value is ProductCondition {
  return CONDITION_ORDER.some((option) => option === value);
}

function isGpuSeries(value: string): value is GpuSeries {
  return GPU_ORDER.some((option) => option === value);
}

type ParsedNumber = { kind: 'empty' } | { kind: 'value'; value: number } | { kind: 'invalid' };

function parseWholeNumber(text: string): ParsedNumber {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { kind: 'empty' };
  const value = Number(trimmed);
  if (!Number.isInteger(value) || value < 0) return { kind: 'invalid' };
  return { kind: 'value', value };
}

const FIELD =
  'mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none';
const LABEL = 'block text-sm font-medium text-neutral-700';

interface ProductEditorProps {
  /** null means a new product. */
  product: Product | null;
  /** Called after a successful save or delete; the parent closes the editor. */
  onSaved: () => void;
  onCancel: () => void;
}

export function ProductEditor({ product, onSaved, onCancel }: ProductEditorProps) {
  const [productId] = useState(() => product?.id ?? newProductId());
  const isNew = product === null;
  const isShipped = product !== null && CATALOG.some((item) => item.id === product.id);

  const [name, setName] = useState(product?.name ?? '');
  const [brand, setBrand] = useState(product?.brand ?? '');
  const [category, setCategory] = useState<ProductCategory>(product?.category ?? 'laptops');
  const [gpuSeries, setGpuSeries] = useState<GpuSeries | ''>(product?.gpuSeries ?? '');
  const [priceText, setPriceText] = useState(
    product !== null && product.price !== null ? String(product.price) : ''
  );
  const [originalPriceText, setOriginalPriceText] = useState(
    product?.originalPrice !== undefined ? String(product.originalPrice) : ''
  );
  const [condition, setCondition] = useState<ProductCondition>(product?.condition ?? 'ungraded');
  const [stockText, setStockText] = useState(
    product === null ? '1' : product.stockCount === null ? '' : String(product.stockCount)
  );
  const [specs, setSpecs] = useState<ProductSpec[]>(() => product?.specs.map((spec) => ({ ...spec })) ?? []);
  const [specsConfirmed, setSpecsConfirmed] = useState(product?.specsConfirmed ?? false);
  const [description, setDescription] = useState(product?.description ?? '');
  const [isPreOrder, setIsPreOrder] = useState(product?.isPreOrder ?? false);
  const [isRare, setIsRare] = useState(product?.isRare ?? false);
  const [images, setImages] = useState<string[]>(() => (product ? [...product.images] : []));
  const [imageIsPlaceholder, setImageIsPlaceholder] = useState(product?.imageIsPlaceholder ?? false);

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isBusy, onCancel]);

  const updateSpec = (index: number, patch: Partial<ProductSpec>) => {
    setSpecs((prev) => prev.map((spec, position) => (position === index ? { ...spec, ...patch } : spec)));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    setError('');

    if (name.trim().length === 0 || brand.trim().length === 0) {
      setError('Name and brand are required.');
      return;
    }

    const price = parseWholeNumber(priceText);
    const originalPrice = parseWholeNumber(originalPriceText);
    const stock = parseWholeNumber(stockText);

    if (price.kind === 'invalid' || (price.kind === 'value' && price.value === 0)) {
      setError('Price must be a whole number above zero, or left blank for "Price on request".');
      return;
    }
    if (originalPrice.kind === 'invalid') {
      setError('Original price must be a whole number, or left blank.');
      return;
    }
    if (originalPrice.kind === 'value') {
      if (price.kind !== 'value') {
        setError('Set a price before adding an original price.');
        return;
      }
      if (originalPrice.value <= price.value) {
        setError('Original price must be higher than the selling price.');
        return;
      }
    }
    if (stock.kind === 'invalid') {
      setError('Stock must be a whole number (0 means sold out), or left blank if not tracked.');
      return;
    }
    if (images.length === 0) {
      setError('Add at least one photo.');
      return;
    }

    const cleanedSpecs = specs
      .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() }))
      .filter((spec) => spec.label.length > 0 && spec.value.length > 0);
    const trimmedDescription = description.trim();

    const next: Product = {
      id: productId,
      name: name.trim(),
      brand: brand.trim(),
      category,
      price: price.kind === 'value' ? price.value : null,
      condition,
      specs: cleanedSpecs,
      specsConfirmed,
      stockCount: stock.kind === 'value' ? stock.value : null,
      isPreOrder,
      isRare,
      images,
      imageIsPlaceholder,
      listedAt: product?.listedAt ?? new Date().toISOString(),
      ...(category === 'gaming_laptops' && gpuSeries !== '' ? { gpuSeries } : {}),
      ...(originalPrice.kind === 'value' ? { originalPrice: originalPrice.value } : {}),
      ...(trimmedDescription.length > 0 ? { description: trimmedDescription } : {})
    };

    setIsBusy(true);
    const result = await saveProduct(next);
    setIsBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSaved();
  };

  const handleDelete = async () => {
    if (product === null || isShipped || isBusy) return;
    const confirmed = window.confirm(`Delete "${product.name}" from the store? This cannot be undone.`);
    if (!confirmed) return;

    setIsBusy(true);
    setError('');
    const result = await removeProduct(product.id);
    setIsBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="mx-auto my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="product-editor-title" className="text-lg font-semibold text-neutral-900">
            {isNew ? 'Add product' : 'Edit product'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
          >
            Close
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-name" className={LABEL}>
                Name
              </label>
              <input id="pe-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
            </div>
            <div>
              <label htmlFor="pe-brand" className={LABEL}>
                Brand
              </label>
              <input
                id="pe-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className={FIELD}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pe-category" className={LABEL}>
                Category
              </label>
              <select
                id="pe-category"
                value={category}
                onChange={(e) => {
                  if (isProductCategory(e.target.value)) setCategory(e.target.value);
                }}
                className={FIELD}
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-condition" className={LABEL}>
                Condition
              </label>
              <select
                id="pe-condition"
                value={condition}
                onChange={(e) => {
                  if (isCondition(e.target.value)) setCondition(e.target.value);
                }}
                className={FIELD}
              >
                {CONDITION_ORDER.map((option) => (
                  <option key={option} value={option}>
                    {CONDITION_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>

            {category === 'gaming_laptops' && (
              <div>
                <label htmlFor="pe-gpu" className={LABEL}>
                  Graphics series
                </label>
                <select
                  id="pe-gpu"
                  value={gpuSeries}
                  onChange={(e) => {
                    if (e.target.value === '') setGpuSeries('');
                    else if (isGpuSeries(e.target.value)) setGpuSeries(e.target.value);
                  }}
                  className={FIELD}
                >
                  <option value="">Not set</option>
                  {GPU_ORDER.map((option) => (
                    <option key={option} value={option}>
                      {GPU_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pe-price" className={LABEL}>
                Price (naira)
              </label>
              <input
                id="pe-price"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-xs text-neutral-500">Blank shows "Price on request".</p>
            </div>
            <div>
              <label htmlFor="pe-original" className={LABEL}>
                Original price (naira)
              </label>
              <input
                id="pe-original"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={originalPriceText}
                onChange={(e) => setOriginalPriceText(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-xs text-neutral-500">Optional. Shows the discount.</p>
            </div>
            <div>
              <label htmlFor="pe-stock" className={LABEL}>
                Stock
              </label>
              <input
                id="pe-stock"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={stockText}
                onChange={(e) => setStockText(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-xs text-neutral-500">0 is sold out. Blank means not tracked.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input type="checkbox" checked={isPreOrder} onChange={(e) => setIsPreOrder(e.target.checked)} />
              Pre-order (no warranty)
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input type="checkbox" checked={isRare} onChange={(e) => setIsRare(e.target.checked)} />
              Show in Rare Finds
            </label>
          </div>

          <fieldset className="space-y-3">
            <legend className={LABEL}>Item specifics</legend>
            {specs.map((spec, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={spec.label}
                  onChange={(e) => updateSpec(index, { label: e.target.value })}
                  placeholder="Label, e.g. RAM"
                  aria-label={`Spec ${index + 1} label`}
                  className="w-2/5 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) => updateSpec(index, { value: e.target.value })}
                  placeholder="Value, e.g. 16GB"
                  aria-label={`Spec ${index + 1} value`}
                  className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSpecs((prev) => prev.filter((_, position) => position !== index))}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 hover:border-red-700 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                className="rounded-lg border border-neutral-300 px-3.5 py-2 text-sm text-neutral-900 hover:border-neutral-900"
              >
                Add row
              </button>
              <label className="flex items-center gap-2 text-sm text-neutral-700">
                <input
                  type="checkbox"
                  checked={specsConfirmed}
                  onChange={(e) => setSpecsConfirmed(e.target.checked)}
                />
                Specs are verified (shown to customers)
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="pe-description" className={LABEL}>
              Description
            </label>
            <textarea
              id="pe-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={FIELD}
            />
          </div>

          <div>
            <span className={LABEL}>Photos</span>
            <div className="mt-2">
              <ImageUploader
                productId={productId}
                images={images}
                onChange={setImages}
                onUploaded={() => setImageIsPlaceholder(false)}
              />
            </div>
            {imageIsPlaceholder && (
              <p className="mt-2 text-xs text-neutral-500">
                These photos are marked as representative. Uploading a real photo clears that label.
              </p>
            )}
          </div>

          <p role="alert" aria-live="polite" className="min-h-5 text-sm text-red-700">
            {error}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <div>
              {!isNew && !isShipped && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDelete()}
                  className="rounded-lg border border-neutral-300 px-3.5 py-2 text-sm text-neutral-700 hover:border-red-700 hover:text-red-700 disabled:opacity-40"
                >
                  Delete product
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={isBusy}
                className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm text-neutral-900 hover:border-neutral-900 disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                {isBusy ? 'Saving...' : 'Save product'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}