import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types';
import { getCartCount, getCartTotal, getMaxQuantity } from '../lib/cart';
import { CONDITION_LABELS, formatNaira } from '../lib/format';

const FALLBACK_IMAGE = '/assets/assalafy-logo.webp';

interface CartDrawerProps {
  items: CartItem[];
  onClose: () => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onCheckout: () => void;
}

/** Swaps to the fallback image once, so a missing fallback cannot loop. */
function swapToFallbackImage(event: { currentTarget: HTMLImageElement }): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = 'true';
  image.src = FALLBACK_IMAGE;
}

export function CartDrawer({
  items,
  onClose,
  onChangeQuantity,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-gunmetal-950/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className="flex w-full max-w-md flex-col border-l border-gunmetal-700 bg-gunmetal-900 p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gunmetal-800 pb-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-titanium-100">
            <ShoppingBag className="h-5 w-5 text-amber-glow" />
            Your bag
            <span className="rounded-full bg-amber-glow/10 px-2 py-0.5 text-xs font-semibold text-amber-glow">
              {getCartCount(items)}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="rounded-xl bg-gunmetal-800 p-2 text-titanium-400 transition-colors hover:text-titanium-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 divide-y divide-gunmetal-800 overflow-y-auto py-2">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-gunmetal-700" />
              <p className="text-xs text-titanium-500">Your bag is empty.</p>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3 py-3.5">
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl border border-gunmetal-700 bg-gunmetal-800 p-1.5">
                  <img
                    src={product.images[0] ?? FALLBACK_IMAGE}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain"
                    onError={swapToFallbackImage}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-xs font-bold text-titanium-100">
                    {product.name}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-titanium-500">
                    {CONDITION_LABELS[product.condition]}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-amber-glow">
                    {formatNaira(product.price ?? 0)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(product.id, -1)}
                      aria-label={`Decrease quantity of ${product.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-lg border border-gunmetal-700 bg-gunmetal-800 text-titanium-300 transition-colors hover:bg-gunmetal-700"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-titanium-100">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeQuantity(product.id, 1)}
                      disabled={quantity >= getMaxQuantity(product)}
                      aria-label={`Increase quantity of ${product.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-lg border border-gunmetal-700 bg-gunmetal-800 text-titanium-300 transition-colors hover:bg-gunmetal-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span className="text-xs font-bold text-titanium-100">
                    {formatNaira((product.price ?? 0) * quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(product.id)}
                    aria-label={`Remove ${product.name} from bag`}
                    className="p-1 text-titanium-600 transition-colors hover:text-status-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-gunmetal-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase text-titanium-400">Subtotal</span>
              <span className="text-lg font-black text-amber-glow">
                {formatNaira(getCartTotal(items))}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-glow py-3.5 text-xs font-bold uppercase tracking-wider text-gunmetal-950 transition-colors hover:bg-amber-hover"
            >
              <span>Proceed to checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}