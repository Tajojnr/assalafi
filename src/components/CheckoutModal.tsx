import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { CartItem, Order } from '../types';
import { getCartTotal } from '../lib/cart';
import { PRICE_ON_REQUEST, formatNaira } from '../lib/format';
import { SHOP, whatsappUrl } from '../lib/policy';
import { addOrder } from '../lib/storage';
import { insertOrderToDB, isSupabaseConfigured } from '../lib/supabase';
import { toWhatsappNumber } from './admin/contact';

/** Time the confirmation stays on screen before WhatsApp opens. */
const REDIRECT_DELAY_MS = 1500;

const FIELD =
  'mt-1.5 w-full rounded-lg border border-gunmetal-600 bg-gunmetal-800 px-3.5 py-3 text-base text-titanium-100 placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm';
const LABEL = 'block text-sm font-medium text-titanium-300';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onClearCart: () => void;
}

function newOrderNumber(): string {
  return `AS-${Math.floor(100000 + Math.random() * 900000)}`;
}

function buildWhatsappMessage(order: Order): string {
  const lines = order.items
    .map(({ product, quantity }) => {
      const lineTotal =
        product.price !== null ? formatNaira(product.price * quantity) : PRICE_ON_REQUEST;
      return `- ${product.name} x${quantity}: ${lineTotal}`;
    })
    .join('\n');

  return (
    `Assalamu alaykum ${SHOP.name}.\n` +
    `I placed order ${order.orderNumber}.\n\n` +
    `Items:\n${lines}\n\n` +
    `Total: ${formatNaira(order.totalAmount)}\n` +
    `Name: ${order.customerName}\n` +
    `Phone: ${order.customerPhone}\n` +
    `Delivery address: ${order.deliveryAddress}\n\n` +
    `Please confirm my order.`
  );
}

export function CheckoutModal({ isOpen, onClose, items, onClearCart }: CheckoutModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const total = getCartTotal(items);
  const hasUnpricedItem = items.some((item) => item.product.price === null);

  const closeAndReset = useCallback(() => {
    clearTimeout(redirectTimer.current);
    setCompletedOrder(null);
    setError('');
    setFallbackUrl(null);
    onClose();
  }, [onClose]);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) closeAndReset();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, closeAndReset]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || items.length === 0 || hasUnpricedItem) return;

    const customerName = name.trim();
    const customerPhone = phone.trim();
    const deliveryAddress = address.trim();

    if (customerName.length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (toWhatsappNumber(customerPhone) === null) {
      setError('Enter a valid phone number, for example 08012345678.');
      return;
    }
    if (deliveryAddress.length < 10) {
      setError('Enter your full delivery address, including the town and state.');
      return;
    }

    const order: Order = {
      id: crypto.randomUUID(),
      orderNumber: newOrderNumber(),
      customerName,
      customerPhone,
      deliveryAddress,
      items: items.map((item) => ({ ...item })),
      totalAmount: total,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString(),
    };
    const orderUrl = whatsappUrl(buildWhatsappMessage(order));

    setIsSubmitting(true);
    setError('');
    setFallbackUrl(null);

    if (isSupabaseConfigured) {
      const saved = await insertOrderToDB(order).catch(() => false);
      if (!saved) {
        setError(
          'We could not record your order online. Try again, or send the order to the shop on WhatsApp.',
        );
        setFallbackUrl(orderUrl);
        setIsSubmitting(false);
        return;
      }
    }

    addOrder(order);
    onClearCart();
    setCompletedOrder(order);
    setIsSubmitting(false);

    // Same-tab navigation is not blocked by popup blockers, unlike window.open after an await.
    redirectTimer.current = setTimeout(() => window.location.assign(orderUrl), REDIRECT_DELAY_MS);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gunmetal-950/85 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!isSubmitting) closeAndReset();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-6 text-titanium-100 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={closeAndReset}
          disabled={isSubmitting}
          aria-label="Close checkout"
          className="absolute right-4 top-4 rounded-lg border border-gunmetal-600 px-3 py-1.5 text-sm text-titanium-300 transition-colors hover:border-titanium-300 hover:text-titanium-100 disabled:opacity-40"
        >
          Close
        </button>

        {completedOrder === null ? (
          <div>
            <h2 id="checkout-title" className="pr-20 text-lg font-semibold text-titanium-100">
              Checkout
            </h2>
            <p className="mt-1 text-sm text-titanium-400">
              Your order goes to {SHOP.name}, then you confirm it with the shop on WhatsApp.
            </p>

            <ul className="mt-5 max-h-44 divide-y divide-gunmetal-800 overflow-y-auto rounded-lg border border-gunmetal-700 bg-gunmetal-950/40 px-3.5">
              {items.map((item) => (
                <li key={item.product.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-titanium-100">
                    {item.quantity} x {item.product.name}
                  </span>
                  <span className="flex-shrink-0 text-titanium-300">
                    {item.product.price !== null
                      ? formatNaira(item.product.price * item.quantity)
                      : PRICE_ON_REQUEST}
                  </span>
                </li>
              ))}
              <li className="flex justify-between py-2.5 text-sm font-semibold text-titanium-100">
                <span>Total</span>
                <span className="text-amber-glow">{formatNaira(total)}</span>
              </li>
            </ul>

            {hasUnpricedItem && (
              <p className="mt-3 text-sm text-status-danger">
                An item in your bag has no price yet. Remove it, or ask the shop about it on WhatsApp.
              </p>
            )}

            <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="checkout-name" className={LABEL}>
                  Full name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError('');
                  }}
                  className={FIELD}
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className={LABEL}>
                  Phone number (WhatsApp)
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 08012345678"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setError('');
                  }}
                  className={FIELD}
                />
              </div>

              <div>
                <label htmlFor="checkout-address" className={LABEL}>
                  Delivery address
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  autoComplete="street-address"
                  placeholder="House number, street, town and state"
                  value={address}
                  onChange={(event) => {
                    setAddress(event.target.value);
                    setError('');
                  }}
                  className={FIELD}
                />
              </div>

              <div role="alert" aria-live="polite" className="min-h-5 space-y-2 text-sm text-status-danger">
                {error !== '' && <p>{error}</p>}
                {fallbackUrl !== null && (
                  <a
                    href={fallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-amber-glow underline underline-offset-2"
                  >
                    Send this order on WhatsApp instead
                  </a>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || items.length === 0 || hasUnpricedItem}
                className="w-full rounded-lg bg-amber-glow px-4 py-3 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSubmitting ? 'Placing order...' : 'Place order'}
              </button>
            </form>
          </div>
        ) : (
          <div>
            <h2 id="checkout-title" className="pr-20 text-lg font-semibold text-titanium-100">
              Order {completedOrder.orderNumber} placed
            </h2>
            <p className="mt-1 text-sm text-titanium-400" role="status">
              Opening WhatsApp so the shop can confirm your order. If it does not open, use the
              button below.
            </p>

            <dl className="mt-5 space-y-2 rounded-lg border border-gunmetal-700 bg-gunmetal-950/40 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-titanium-400">Name</dt>
                <dd className="text-right font-medium text-titanium-100">
                  {completedOrder.customerName}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-titanium-400">Phone</dt>
                <dd className="text-right font-medium text-titanium-100">
                  {completedOrder.customerPhone}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-titanium-400">Total</dt>
                <dd className="text-right font-medium text-amber-glow">
                  {formatNaira(completedOrder.totalAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-titanium-400">Status</dt>
                <dd className="text-right font-medium text-titanium-100">Awaiting confirmation</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={whatsappUrl(buildWhatsappMessage(completedOrder))}
                className="rounded-lg bg-amber-glow px-4 py-3 text-center text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover"
              >
                Open WhatsApp now
              </a>
              <button
                type="button"
                onClick={closeAndReset}
                className="rounded-lg border border-gunmetal-600 px-4 py-2.5 text-sm text-titanium-300 transition-colors hover:border-titanium-300 hover:text-titanium-100"
              >
                Back to the store
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}