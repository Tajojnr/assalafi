import { useMemo, useState } from 'react';
import type { CustomOrder, CustomOrderStatus } from '../../types';
import { formatNaira } from '../../lib/format';
import { SHOP } from '../../lib/policy';
import { getCustomOrders, saveCustomOrders } from '../../lib/storage';
import { updateCustomOrderStatusInDB } from '../../lib/supabase';
import { customerWhatsappUrl } from './contact';
import type { DataSource } from './useAdminData';

type StatusFilter = 'ALL' | CustomOrderStatus;

const FILTERS: readonly StatusFilter[] = ['ALL', 'PENDING', 'CONTACTED', 'FULFILLED'];

const STATUS_LABELS: Readonly<Record<StatusFilter, string>> = {
  ALL: 'All',
  PENDING: 'New',
  CONTACTED: 'Contacted',
  FULFILLED: 'Fulfilled'
};

const STATUS_BADGE: Readonly<Record<CustomOrderStatus, string>> = {
  PENDING: 'border-amber-glow/40 bg-amber-dim text-amber-glow',
  CONTACTED: 'border-gunmetal-600 bg-gunmetal-800 text-titanium-200',
  FULFILLED: 'border-status-success/40 bg-status-success/10 text-status-success'
};

interface CustomOrdersTabProps {
  customOrders: readonly CustomOrder[];
  source: DataSource;
  onChanged: () => Promise<void>;
}

export function CustomOrdersTab({ customOrders, source, onChanged }: CustomOrdersTabProps) {
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      ALL: customOrders.length,
      PENDING: 0,
      CONTACTED: 0,
      FULFILLED: 0
    };
    customOrders.forEach((request) => {
      result[request.status] += 1;
    });
    return result;
  }, [customOrders]);

  const visible = useMemo(
    () =>
      customOrders
        .filter((request) => filter === 'ALL' || request.status === filter)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [customOrders, filter]
  );

  const applyStatus = async (request: CustomOrder, status: CustomOrderStatus) => {
    setBusyId(request.id);
    setError('');

    if (source === 'cloud') {
      const saved = await updateCustomOrderStatusInDB(request.id, status);
      if (!saved) {
        setError(`Could not update the request from ${request.customerName}. Try again.`);
        setBusyId(null);
        return;
      }
    }

    saveCustomOrders(
      getCustomOrders().map((item) => (item.id === request.id ? { ...item, status } : item))
    );
    await onChanged();
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      {source === 'local' && (
        <p className="rounded-xl border border-amber-glow/30 bg-amber-dim px-4 py-3 text-sm text-titanium-100">
          Showing requests saved in this browser only. Requests sent from other devices will not appear until the
          cloud connection works.
        </p>
      )}

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-3 sm:p-4">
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
              {STATUS_LABELS[option]} ({counts[option]})
            </button>
          );
        })}
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-status-danger">
        {error}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-12 text-center text-sm text-titanium-400">
          {customOrders.length === 0 ? 'No custom requests yet.' : 'No requests match this filter.'}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          {visible.map((request) => {
            const isBusy = busyId === request.id;
            const replyUrl = customerWhatsappUrl(
              request.customerPhone,
              `Assalamu alaykum ${request.customerName}, this is ${SHOP.name} about your request for ${request.deviceRequested}.`
            );

            return (
              <li
                key={request.id}
                className="space-y-3 rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-titanium-100">
                      {request.customerName}
                    </h3>
                    <p className="text-sm text-titanium-400">{request.customerPhone}</p>
                  </div>
                  <span
                    className={`flex-shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[request.status]}`}
                  >
                    {STATUS_LABELS[request.status]}
                  </span>
                </div>

                <div className="space-y-1 rounded-xl border border-gunmetal-800 bg-gunmetal-950 p-3 text-sm">
                  <p className="break-words font-semibold text-titanium-100">{request.deviceRequested}</p>
                  <p className="break-words text-titanium-400">{request.targetSpecs}</p>
                  <p className="text-titanium-100">
                    Budget:{' '}
                    <span className="font-semibold">
                      {request.budgetNaira > 0 ? formatNaira(request.budgetNaira) : 'Not stated'}
                    </span>
                  </p>
                </div>

                <p className="text-[11px] text-titanium-500">
                  Received {new Date(request.createdAt).toLocaleDateString('en-GB')}
                </p>

                <div className="flex flex-wrap items-center gap-2 border-t border-gunmetal-800 pt-3">
                  {replyUrl ? (
                    <a
                      href={replyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-xl bg-amber-glow px-3.5 py-2.5 text-center text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover sm:flex-none"
                    >
                      Reply on WhatsApp
                    </a>
                  ) : (
                    <span className="text-xs text-titanium-500">Phone number is not usable for WhatsApp</span>
                  )}

                  {request.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void applyStatus(request, 'CONTACTED')}
                      className="flex-1 rounded-xl border border-gunmetal-700 px-3.5 py-2.5 text-sm font-semibold text-titanium-100 transition-colors hover:border-amber-glow disabled:opacity-40 sm:flex-none"
                    >
                      Mark contacted
                    </button>
                  )}

                  {request.status !== 'FULFILLED' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void applyStatus(request, 'FULFILLED')}
                      className="flex-1 rounded-xl border border-gunmetal-700 px-3.5 py-2.5 text-sm font-semibold text-titanium-100 transition-colors hover:border-amber-glow disabled:opacity-40 sm:flex-none"
                    >
                      Mark fulfilled
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}