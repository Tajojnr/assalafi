import { useState } from 'react';
import type { Product } from '../../types';
import { getCloudProducts, setCloudProducts } from '../../lib/storage';
import { isSupabaseConfigured, seedProductsToDB } from '../../lib/supabase';
import type { AdminData } from './useAdminData';

interface DataSyncTabProps {
  products: readonly Product[];
  sources: AdminData['sources'];
}

type Notice = { kind: 'success' | 'error'; text: string } | null;

const SOURCE_ROWS: readonly { key: keyof AdminData['sources']; label: string }[] = [
  { key: 'orders', label: 'Orders' },
  { key: 'customOrders', label: 'Custom requests' },
  { key: 'expenses', label: 'Expenses' }
];

export function DataSyncTab({ products, sources }: DataSyncTabProps) {
  const [isPushing, setIsPushing] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const cloudCount = getCloudProducts().length;

  const handlePush = async () => {
    if (isPushing) return;

    if (cloudCount > 0) {
      const confirmed = window.confirm(
        'The cloud catalogue already has products. Pushing replaces cloud entries that share an id with the ' +
          'versions in this browser, including any newer edits made on another device. Continue?'
      );
      if (!confirmed) return;
    }

    setIsPushing(true);
    setNotice(null);
    const result = await seedProductsToDB([...products]);
    setIsPushing(false);

    if (result.error !== null) {
      setNotice({ kind: 'error', text: `The push failed: ${result.error}` });
      return;
    }

    setCloudProducts(products);
    setNotice({ kind: 'success', text: `${products.length} products are now in the cloud catalogue.` });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <h2 className="text-base font-semibold text-neutral-900">Cloud connection</h2>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2.5">
            <dt className="text-neutral-600">Supabase</dt>
            <dd className="font-medium text-neutral-900">
              {isSupabaseConfigured ? 'Configured' : 'Not configured'}
            </dd>
          </div>
          {SOURCE_ROWS.map((row) => (
            <div key={row.key} className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2.5">
              <dt className="text-neutral-600">{row.label}</dt>
              <dd className="font-medium text-neutral-900">
                {sources[row.key] === 'cloud' ? 'Loaded from the cloud' : 'This browser only'}
              </dd>
            </div>
          ))}
        </dl>

        <p className="text-xs text-neutral-500">
          Anything marked "This browser only" was not reachable in the cloud on the last refresh, so records from
          other devices are not shown.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
        <h2 className="text-base font-semibold text-neutral-900">Product catalogue</h2>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2.5">
            <dt className="text-neutral-600">Products in this browser</dt>
            <dd className="font-medium text-neutral-900">{products.length}</dd>
          </div>
          <div className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2.5">
            <dt className="text-neutral-600">Products in the cloud cache</dt>
            <dd className="font-medium text-neutral-900">{cloudCount}</dd>
          </div>
        </dl>

        <p className="text-sm text-neutral-600">
          Customers see the cloud catalogue once it has products. Push the catalogue once to switch the store over,
          and use this again only if the cloud copy needs to be rebuilt.
        </p>

        <button
          type="button"
          disabled={isPushing || !isSupabaseConfigured || products.length === 0}
          onClick={() => void handlePush()}
          className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPushing ? 'Pushing...' : 'Push catalogue to the cloud'}
        </button>

        <p
          role="status"
          aria-live="polite"
          className={`min-h-5 text-sm ${notice?.kind === 'error' ? 'text-red-700' : 'text-neutral-900'}`}
        >
          {notice?.text ?? ''}
        </p>
      </section>
    </div>
  );
}