import { useMemo, useState } from 'react';
import { formatNaira } from '../../lib/format';
import { SHOP } from '../../lib/policy';
import { customerWhatsappUrl } from './contact';
import type { CustomerRecord } from './admin-analytics';

type CustomerSort = 'spend' | 'orders' | 'name';

const SORT_LABELS: Readonly<Record<CustomerSort, string>> = {
  spend: 'Highest spend',
  orders: 'Most orders',
  name: 'Name'
};

const SORT_ORDER: readonly CustomerSort[] = ['spend', 'orders', 'name'];

interface CustomersTabProps {
  customers: readonly CustomerRecord[];
}

export function CustomersTab({ customers }: CustomersTabProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<CustomerSort>('spend');

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = customers.filter(
      (customer) =>
        query.length === 0 ||
        customer.name.toLowerCase().includes(query) ||
        customer.phone.includes(query)
    );

    return filtered.slice().sort((a, b) => {
      if (sort === 'orders') return b.orderCount - a.orderCount;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return b.totalSpend - a.totalSpend;
    });
  }, [customers, search, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or phone"
          aria-label="Search customers"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none lg:max-w-sm"
        />

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {SORT_ORDER.map((option) => {
            const isActive = sort === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSort(option)}
                aria-pressed={isActive}
                className={`flex-shrink-0 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                  isActive
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'
                }`}
              >
                {SORT_LABELS[option]}
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-12 text-center text-sm text-neutral-500">
          {customers.length === 0
            ? 'Customers appear here once the first order is placed.'
            : 'No customers match your search.'}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((customer) => {
            const chatUrl = customerWhatsappUrl(
              customer.phone,
              `Assalamu alaykum ${customer.name}, this is ${SHOP.name}.`
            );

            return (
              <li key={customer.phone} className="space-y-3 rounded-xl border border-neutral-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-neutral-900">{customer.name}</h3>
                    <p className="text-sm text-neutral-600">{customer.phone}</p>
                  </div>
                  <span
                    className={`flex-shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      customer.isReturning
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    {customer.isReturning ? 'Returning' : 'First order'}
                  </span>
                </div>

                <div className="flex justify-between border-t border-neutral-100 pt-3 text-sm">
                  <span className="text-neutral-600">
                    {customer.orderCount} {customer.orderCount === 1 ? 'order' : 'orders'}
                  </span>
                  <span className="font-semibold text-neutral-900">{formatNaira(customer.totalSpend)}</span>
                </div>

                {chatUrl ? (
                  <a
                    href={chatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg border border-neutral-300 px-3 py-2 text-center text-sm text-neutral-900 hover:border-neutral-900"
                  >
                    Message on WhatsApp
                  </a>
                ) : (
                  <p className="text-center text-xs text-neutral-500">Phone number is not usable for WhatsApp</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}