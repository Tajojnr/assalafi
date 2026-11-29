import { useMemo } from 'react';
import type { CustomOrder, Expense, Order, Product } from '../../types';
import { formatNaira } from '../../lib/format';
import { buildMorningBriefing, computeAnalytics, computeCustomers } from './admin-analytics';
import { AdminBriefingAvatar, type BriefingLine, type BriefingTone } from './AdminBriefingAvatar';
import { useSiteStats, type SiteStats } from './useSiteStats';

/** Tabs a briefing line can open. AdminDashboard's tab ids include all of these. */
export type OverviewTarget = 'orders' | 'custom' | 'inventory' | 'customers' | 'expenses';

interface OverviewTabProps {
  orders: readonly Order[];
  customOrders: readonly CustomOrder[];
  expenses: readonly Expense[];
  products: readonly Product[];
  isLoading?: boolean;
  adminName?: string | null;
  onNavigate: (tab: OverviewTarget) => void;
}

interface Figure {
  label: string;
  value: string;
  note: string;
  isNegative?: boolean;
  isFeatured?: boolean;
}

type Analytics = ReturnType<typeof computeAnalytics>;

/** The number a briefing line ends with, e.g. "Listings without a price: 49." gives 49. */
function trailingCount(text: string): number | undefined {
  const match = /(\d[\d,]*)\.?\s*$/.exec(text);
  return match ? Number(match[1].replace(/,/g, '')) : undefined;
}

/** Decides where a briefing line leads and how the avatar should feel about it. */
function describeLine(text: string, analytics: Analytics): { tab?: OverviewTarget; tone: BriefingTone } {
  const count = trailingCount(text);
  const needsAttention: BriefingTone = count !== undefined && count > 0 ? 'warn' : 'good';

  if (/awaiting payment/i.test(text)) {
    return { tab: 'orders', tone: analytics.pendingCount > 0 ? 'warn' : 'good' };
  }
  if (/verified sales/i.test(text)) {
    return { tab: 'orders', tone: analytics.totalRevenue > 0 ? 'good' : 'neutral' };
  }
  if (/without a price/i.test(text)) return { tab: 'inventory', tone: needsAttention };
  if (/not yet graded|representative image/i.test(text)) {
    return { tab: 'inventory', tone: count !== undefined && count > 0 ? 'neutral' : 'good' };
  }
  if (/custom/i.test(text)) return { tab: 'custom', tone: needsAttention };
  if (/expense/i.test(text)) return { tab: 'expenses', tone: 'neutral' };
  if (/customer/i.test(text)) return { tab: 'customers', tone: 'neutral' };

  return { tone: 'neutral' };
}

/** Splits the briefing text into the opening greeting and its bullet lines. */
function parseBriefing(briefing: string, analytics: Analytics): { greeting: string; lines: BriefingLine[] } {
  const rows = briefing
    .split('\n')
    .map((row) => row.trim())
    .filter(Boolean);

  const isBullet = (row: string) => /^[-•*]\s+/.test(row);
  const firstBullet = rows.findIndex(isBullet);
  const greetingRows = firstBullet === -1 ? rows : rows.slice(0, firstBullet);
  const lineRows = firstBullet === -1 ? [] : rows.slice(firstBullet);

  return {
    greeting: greetingRows.join(' '),
    lines: lineRows.map((row, index) => {
      const text = row.replace(/^[-•*]\s+/, '');
      return { id: `line-${index}`, text, ...describeLine(text, analytics) };
    })
  };
}

/** Website and app lines for the briefing. Information only, so they have no tab to open. */
function buildSiteLines(stats: SiteStats | null): BriefingLine[] {
  if (stats === null) return [];

  const people = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'person' : 'people'}`;

  return [
    {
      id: 'site-visitors',
      text: `Website visitors in the last 24 hours: ${stats.visitorsToday.toLocaleString()} (${stats.visitorsWeek.toLocaleString()} this week).`,
      tone: 'neutral'
    },
    {
      id: 'site-installs',
      text: `App installs this week: ${stats.installsWeek.toLocaleString()} (${stats.installsTotal.toLocaleString()} in total).`,
      tone: stats.installsWeek > 0 ? 'good' : 'neutral'
    },
    {
      id: 'site-app-users',
      text: `Opened the shop as an app this week: ${people(stats.appUsersWeek)}.`,
      tone: stats.appUsersWeek > 0 ? 'good' : 'neutral'
    }
  ];
}

export function OverviewTab({
  orders,
  customOrders,
  expenses,
  products,
  isLoading = false,
  adminName = null,
  onNavigate
}: OverviewTabProps) {
  const analytics = useMemo(() => computeAnalytics(orders, expenses), [orders, expenses]);
  const customers = useMemo(() => computeCustomers(orders), [orders]);
  const briefing = useMemo(
() => buildMorningBriefing(analytics, products, customOrders, adminName),
  [analytics, products, customOrders, adminName]
  );
  const parsed = useMemo(() => parseBriefing(briefing, analytics), [briefing, analytics]);

  const site = useSiteStats(isLoading);
  const briefingLines = useMemo(
    () => [...parsed.lines, ...buildSiteLines(site.stats)],
    [parsed.lines, site.stats]
  );

  const returningCount = customers.filter((customer) => customer.isReturning).length;

  const figures: readonly Figure[] = [
    {
      label: 'Verified sales',
      value: formatNaira(analytics.totalRevenue),
      note: 'Paid and dispatched orders',
      isFeatured: true
    },
    {
      label: 'Net profit',
      value: formatNaira(analytics.netProfit),
      note: 'Sales minus logged expenses',
      isNegative: analytics.netProfit < 0
    },
    {
      label: 'Awaiting payment',
      value: formatNaira(analytics.pendingRevenue),
      note: `${analytics.pendingCount} ${analytics.pendingCount === 1 ? 'order' : 'orders'}`
    },
    {
      label: 'Expenses',
      value: formatNaira(analytics.totalExpenses),
      note: `${expenses.length} recorded`
    },
    {
      label: 'Customers',
      value: String(customers.length),
      note: `${returningCount} returning`
    }
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminBriefingAvatar
        greeting={parsed.greeting}
        lines={briefingLines}
        isLoading={isLoading || site.isLoading}
        onNavigate={(tab) => onNavigate(tab as OverviewTarget)}
      />

      <section aria-label="Key figures">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {figures.map((figure) => (
            <div
              key={figure.label}
              className={`rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-4 ${
                figure.isFeatured ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-titanium-400">
                {figure.label}
              </dt>
              <dd
                className={`mt-1.5 break-words text-lg font-bold ${
                  figure.isNegative ? 'text-status-danger' : 'text-titanium-100'
                } ${figure.isFeatured ? 'text-2xl lg:text-lg' : ''}`}
              >
                {figure.value}
              </dd>
              <p className="mt-0.5 text-xs text-titanium-500">{figure.note}</p>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}