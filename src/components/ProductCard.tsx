import { MessageCircle, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { sounds } from '../lib/audio';
import {
  CONDITION_LABELS,
  canAddToCart,
  formatNaira,
  formatPrice,
  getAvailabilityLabel,
  getDiscountPercent,
  getSpec,
} from '../lib/format';
import { WARRANTY_DAYS, whatsappUrl } from '../lib/policy';

const CARD_SPEC_LABELS = ['Processor', 'Memory', 'Storage'] as const;

interface ProductCardProps {
  product: Product;
  onOpen: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

/** Warranty wording next to the buy action. Only claims what the signed policy covers. */
function getTrustLine(product: Product): string | null {
  if (product.isPreOrder) return 'Pre-order: not covered by warranty';
  if (product.category === 'gaming_laptops' || product.category === 'laptops') {
    return `${WARRANTY_DAYS}-day warranty`;
  }
  return null;
}

export function ProductCard({ product, onOpen, onAddToCart }: ProductCardProps) {
  const image = product.images[0];
  const discount = getDiscountPercent(product);
  const trustLine = getTrustLine(product);
  const purchasable = canAddToCart(product);
  const soldOut = product.stockCount === 0;

  const specRows = product.specsConfirmed
    ? CARD_SPEC_LABELS.flatMap((label) => {
        const value = getSpec(product, label);
        return value ? [{ label, value }] : [];
      })
    : [];

  const enquiryUrl = whatsappUrl(`Hello, I would like to ask about the ${product.name}.`);

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-gunmetal-900 p-4 transition-colors ${
        product.isRare
          ? 'border-amber-glow/40 hover:border-amber-glow'
          : 'border-gunmetal-700 hover:border-titanium-400'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          sounds.click();
          onOpen(product);
        }}
        className="flex flex-1 flex-col text-left"
        aria-label={`View details for ${product.name}`}
      >
        <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-gunmetal-800">
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              className="max-h-full w-auto object-contain"
            />
          ) : (
            <span className="text-xs text-titanium-400">No photo yet</span>
          )}
          {product.imageIsPlaceholder && (
            <span className="absolute bottom-2 left-2 rounded bg-gunmetal-950/80 px-2 py-0.5 text-[10px] text-titanium-300">
              Representative image
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-gunmetal-700 bg-gunmetal-800 px-2 py-0.5 text-[10px] font-medium text-titanium-300">
            {CONDITION_LABELS[product.condition]}
          </span>
          {discount !== null && (
            <span className="rounded bg-amber-glow px-2 py-0.5 text-[10px] font-bold text-gunmetal-950">
              {discount}% off
            </span>
          )}
          {product.isRare && (
            <span className="rounded border border-amber-glow/50 px-2 py-0.5 text-[10px] font-medium text-amber-glow">
              Rare find
            </span>
          )}
          {product.isPreOrder && (
            <span className="rounded border border-gunmetal-700 px-2 py-0.5 text-[10px] font-medium text-titanium-300">
              Pre-order
            </span>
          )}
        </div>

        <p className="mt-2 text-xs uppercase tracking-wider text-titanium-400">
          {product.brand}
        </p>
        <h3 className="line-clamp-2 text-sm font-semibold text-titanium-100 sm:text-base">
          {product.name}
        </h3>

        {specRows.length > 0 ? (
          <dl className="mt-2 space-y-0.5 text-[11px] text-titanium-300">
            {specRows.map((row) => (
              <div key={row.label} className="flex gap-1.5">
                <dt className="text-titanium-400">{row.label}:</dt>
                <dd className="truncate" title={row.value}>
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-2 text-[11px] text-titanium-400">Full specs on request</p>
        )}
      </button>

      <div className="mt-3 border-t border-gunmetal-700 pt-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-base font-bold text-amber-glow sm:text-lg">
              {formatPrice(product.price)}
            </div>
            {discount !== null && product.originalPrice !== undefined && (
              <div className="text-xs text-titanium-500 line-through">
                {formatNaira(product.originalPrice)}
              </div>
            )}
            <div className="text-[11px] text-titanium-400">
              {getAvailabilityLabel(product)}
            </div>
          </div>

          {purchasable ? (
            <button
              type="button"
              onClick={() => {
                sounds.click();
                onAddToCart(product);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-amber-glow px-3 py-2 text-xs font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Add to bag</span>
            </button>
          ) : soldOut ? (
            <span className="rounded-xl border border-gunmetal-700 px-3 py-2 text-xs font-bold text-titanium-400">
              Sold out
            </span>
          ) : (
            <a
              href={enquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-amber-glow px-3 py-2 text-xs font-bold text-amber-glow transition-colors hover:bg-amber-glow hover:text-gunmetal-950"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Enquire</span>
            </a>
          )}
        </div>

        {trustLine && <p className="mt-2 text-[11px] text-titanium-400">{trustLine}</p>}
      </div>
    </article>
  );
}

export default ProductCard;