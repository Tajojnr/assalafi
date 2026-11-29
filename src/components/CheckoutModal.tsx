import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { CartItem, Order } from '../types';
import { getCartTotal } from '../lib/cart';
import { PRICE_ON_REQUEST, formatNaira } from '../lib/format';
import { SHOP, whatsappUrl } from '../lib/policy';
import { addOrder } from '../lib/storage';
import { insertOrderToDB, isSupabaseConfigured } from '../lib/supabase';
import { toWhatsappNumber } from './admin/contact';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onClearCart: () => void;
}

const FIELD =
  'mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none';
const LABEL = 'block text-sm font-medium text-neutral-700';

function newOrderNumber(): string {
  return `AS-${Math.floor(100000 + Math.random() * 900000)}`;
}

function buildWhatsappMessage(order: Order): string {
  const lines = order.items.map((item) => `- ${item.product.name} (x${item.quantity})`).join('\n');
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

  const total = getCartTotal(items);
  const hasUnpricedItem = items.some((item) => item.product.price === null);

  const handleClose = () => {
    setCompletedOrder(null);
    setError('');
    setFallbackUrl(null);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        setCompletedOrder(null);
        setError('');
        setFallbackUrl(null);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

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
      createdAt: new Date().toISOString()
    };

    setIsSubmitting(true);
    setError('');
    setFallbackUrl(null);

    if (isSupabaseConfigured) {
      const saved = await insertOrderToDB(order).catch(() => false);
      if (!saved) {
        setError(
          'We could not record your order online. Try again, or send the order to the shop on WhatsApp.'
        );
        setFallbackUrl(whatsappUrl(buildWhatsappMessage(order)));
        setIsSubmitting(false);
        return;
      }
    }

    addOrder(order);
    onClearCart();
    setCompletedOrder(order);
    setIsSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => {
        if (!isSubmitting) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8"
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          aria-label="Close checkout"
          className="absolute right-4 top-4 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
        >
          Close
        </button>

        {completedOrder === null ? (
          <div>
            <h2 id="checkout-title" className="pr-20 text-lg font-semibold text-neutral-900">
              Checkout
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Your order goes to {SHOP.name}, then you confirm it with the shop on WhatsApp.
            </p>

            <ul className="mt-5 max-h-44 divide-y divide-neutral-100 overflow-y-auto rounded-lg border border-neutral-200 px-3.5">
              {items.map((item) => (
                <li key={item.product.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-neutral-900">
                    {item.quantity} x {item.product.name}
                  </span>
                  <span className="flex-shrink-0 text-neutral-700">
                    {item.product.price !== null
                      ? formatNaira(item.product.price * item.quantity)
                      : PRICE_ON_REQUEST}
                  </span>
                </li>
              ))}
              <li className="flex justify-between py-2.5 text-sm font-semibold text-neutral-900">
                <span>Total</span>
                <span>{formatNaira(total)}</span>
              </li>
            </ul>

            {hasUnpricedItem && (
              <p className="mt-3 text-sm text-red-700">
                An item in your cart has no price yet. Remove it, or ask the shop about it on WhatsApp.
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
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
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
                  onChange={(e) => {
                    setPhone(e.target.value);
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
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setError('');
                  }}
                  className={FIELD}
                />
              </div>

              <div role="alert" aria-live="polite" className="min-h-5 space-y-2 text-sm text-red-700">
                {error !== '' && <p>{error}</p>}
                {fallbackUrl !== null && (
                  <a
                    href={fallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block underline underline-offset-2"
                  >
                    Send this order on WhatsApp instead
                  </a>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || items.length === 0 || hasUnpricedItem}
                className="w-full rounded-lg bg-neutral-900 px-4 py-3 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSubmitting ? 'Placing order...' : 'Place order'}
              </button>
            </form>
          </div>
        ) : (
          <div>
            <h2 id="checkout-title" className="pr-20 text-lg font-semibold text-neutral-900">
              Order {completedOrder.orderNumber} placed
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Send it on WhatsApp so the shop can confirm your order.
            </p>

            <dl className="mt-5 space-y-2 rounded-lg bg-neutral-50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Name</dt>
                <dd className="text-right font-medium text-neutral-900">{completedOrder.customerName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Phone</dt>
                <dd className="text-right font-medium text-neutral-900">{completedOrder.customerPhone}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Total</dt>
                <dd className="text-right font-medium text-neutral-900">
                  {formatNaira(completedOrder.totalAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-600">Status</dt>
                <dd className="text-right font-medium text-neutral-900">Awaiting confirmation</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={whatsappUrl(buildWhatsappMessage(completedOrder))}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-neutral-900 px-4 py-3 text-center text-sm font-medium text-white hover:opacity-90"
              >
                Send order on WhatsApp
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm text-neutral-900 hover:border-neutral-900"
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