import { useMemo, useState } from 'react';
import type { Order, OrderStatus } from '../../types';
import { formatNaira } from '../../lib/format';
import { updateOrderStatus } from '../../lib/storage';
import { updateOrderStatusInDB } from '../../lib/supabase';
import { ReceiptModal } from '../ReceiptModal';
import { customerWhatsappUrl } from './contact';
import type { DataSource } from './useAdminData';

type StatusFilter = 'ALL' | OrderStatus;

const FILTERS: readonly StatusFilter[] = [
  'ALL',
  'PENDING_PAYMENT',
  'VERIFIED_PAID',
  'DISPATCHED',
  'CANCELLED'
];

const FILTER_LABELS: Readonly<Record<StatusFilter, string>> = {
  ALL: 'All',
  PENDING_PAYMENT: 'Awaiting payment',
  VERIFIED_PAID: 'Paid',
  DISPATCHED: 'Dispatched',
  CANCELLED: 'Cancelled'
};

const STATUS_BADGE: Readonly<Record<OrderStatus, string>> = {
  PENDING_PAYMENT: 'border-amber-glow/40 bg-amber-dim text-amber-glow',
  VERIFIED_PAID: 'border-status-success/40 bg-status-success/10 text-status-success',
  DISPATCHED: 'border-gunmetal-600 bg-gunmetal-800 text-titanium-200',
  CANCELLED: 'border-gunmetal-700 bg-gunmetal-800 text-titanium-500 line-through'
};

interface OrdersTabProps {
  orders: readonly Order[];
  source: DataSource;
  onChanged: () => Promise<void>;
}

export function OrdersTab({ orders, source, onChanged }: OrdersTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      ALL: orders.length,
      PENDING_PAYMENT: 0,
      VERIFIED_PAID: 0,
      DISPATCHED: 0,
      CANCELLED: 0
    };
    orders.forEach((order) => {
      result[order.status] += 1;
    });
    return result;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders
      .filter((order) => filter === 'ALL' || order.status === filter)
      .filter(
        (order) =>
          query.length === 0 ||
          order.customerName.toLowerCase().includes(query) ||
          order.orderNumber.toLowerCase().includes(query) ||
          order.customerPhone.includes(query)
      )
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, search, filter]);

  const applyStatus = async (order: Order, status: OrderStatus) => {
    setBusyOrderId(order.id);
    setError('');

    if (source === 'cloud') {
      const saved = await updateOrderStatusInDB(order.id, status);
      if (!saved) {
        setError(`Could not update order ${order.orderNumber}. Check your connection and try again.`);
        setBusyOrderId(null);
        return;
      }
    }

    updateOrderStatus(order.id, status);
    await onChanged();
    setBusyOrderId(null);
  };

  const confirmCancel = (order: Order) => {
    const confirmed = window.confirm(
      `Cancel order ${order.orderNumber} for ${order.customerName}? This cannot be undone here.`
    );
    if (confirmed) {
      void applyStatus(order, 'CANCELLED');
    }
  };

  return (
    <div className="space-y-4">
      {source === 'local' && (
        <p className="rounded-xl border border-amber-glow/30 bg-amber-dim px-4 py-3 text-sm text-titanium-100">
          Showing orders saved in this browser only. Orders placed on other devices will not appear until the
          cloud connection works.
        </p>
      )}

      <div className="space-y-3 rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-3 sm:p-4 lg:flex lg:items-center lg:justify-between lg:space-y-0 lg:gap-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order number, customer or phone"
          aria-label="Search orders"
          className="w-full rounded-xl border border-gunmetal-700 bg-gunmetal-950 px-3.5 py-2.5 text-base text-titanium-100 placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm lg:max-w-sm"
        />

        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {FILTERS.map((option) => {
            const isActive = filter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={isActive}
                className={`flex-shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-amber-glow bg-amber-glow text-gunmetal-950'
                    : 'border-gunmetal-700 bg-gunmetal-950 text-titanium-300 hover:border-amber-glow/60'
                }`}
              >
                {FILTER_LABELS[option]} ({counts[option]})
              </button>
            );
          })}
        </div>
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-status-danger">
        {error}
      </p>

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-12 text-center text-sm text-titanium-400">
          {orders.length === 0 ? 'No orders yet.' : 'No orders match your search or filter.'}
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleOrders.map((order) => {
            const whatsappUrl = customerWhatsappUrl(order.customerPhone);
            const isBusy = busyOrderId === order.id;

            return (
              <li
                key={order.id}
                className="flex flex-col gap-4 rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-titanium-100">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[order.status]}`}
                    >
                      {FILTER_LABELS[order.status]}
                    </span>
                    <span className="text-[11px] text-titanium-500">
                      {new Date(order.createdAt).toLocaleString('en-GB')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 text-sm text-titanium-100">
                    <span className="font-semibold">{order.customerName}</span>
                    <span aria-hidden className="text-gunmetal-600">
                      |
                    </span>
                    {whatsappUrl ? (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-glow underline underline-offset-2 hover:text-amber-hover"
                      >
                        {order.customerPhone}
                      </a>
                    ) : (
                      <span>{order.customerPhone}</span>
                    )}
                  </div>

                  <p className="break-words text-sm text-titanium-400">{order.deliveryAddress}</p>

                  <ul className="flex flex-wrap gap-2 border-t border-gunmetal-800 pt-2">
                    {order.items.map((item) => (
                      <li
                        key={`${order.id}-${item.product.id}`}
                        className="rounded-md border border-gunmetal-700 bg-gunmetal-800 px-2.5 py-1 text-xs text-titanium-300"
                      >
                        {item.product.name} (x{item.quantity})
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-3 border-t border-gunmetal-800 pt-3 lg:items-end lg:border-t-0 lg:pt-0">
                  <div className="flex items-baseline justify-between gap-3 lg:block lg:text-right">
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-titanium-400">
                      Total
                    </span>
                    <span className="text-xl font-bold text-titanium-100">
                      {formatNaira(order.totalAmount)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'PENDING_PAYMENT' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void applyStatus(order, 'VERIFIED_PAID')}
                          className="flex-1 rounded-xl bg-amber-glow px-3.5 py-2.5 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:opacity-40 sm:flex-none"
                        >
                          Mark as paid
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => confirmCancel(order)}
                          className="flex-1 rounded-xl border border-gunmetal-700 px-3.5 py-2.5 text-sm font-semibold text-titanium-300 transition-colors hover:border-status-danger hover:text-status-danger disabled:opacity-40 sm:flex-none"
                        >
                          Cancel order
                        </button>
                      </>
                    )}

                    {order.status === 'VERIFIED_PAID' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void applyStatus(order, 'DISPATCHED')}
                        className="flex-1 rounded-xl bg-amber-glow px-3.5 py-2.5 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:opacity-40 sm:flex-none"
                      >
                        Mark as dispatched
                      </button>
                    )}

                    {order.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="flex-1 rounded-xl border border-gunmetal-700 px-3.5 py-2.5 text-sm font-semibold text-titanium-100 transition-colors hover:border-amber-glow sm:flex-none"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {receiptOrder !== null && (
        <ReceiptModal order={receiptOrder} isOpen onClose={() => setReceiptOrder(null)} />
      )}
    </div>
  );
}