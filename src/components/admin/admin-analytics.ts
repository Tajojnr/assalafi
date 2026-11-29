import type { CustomOrder, Expense, Order, Product } from '../../types';
import { formatNaira } from '../../lib/format';
import { SHOP } from '../../lib/policy';

export interface StoreAnalytics {
  totalRevenue: number;
  pendingRevenue: number;
  totalExpenses: number;
  netProfit: number;
  pendingCount: number;
}

export interface CustomerRecord {
  name: string;
  phone: string;
  orderCount: number;
  totalSpend: number;
  isReturning: boolean;
}

export function computeAnalytics(orders: readonly Order[], expenses: readonly Expense[]): StoreAnalytics {
  const totalRevenue = orders
    .filter((order) => order.status === 'VERIFIED_PAID' || order.status === 'DISPATCHED')
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const pending = orders.filter((order) => order.status === 'PENDING_PAYMENT');
  const pendingRevenue = pending.reduce((sum, order) => sum + order.totalAmount, 0);

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return {
    totalRevenue,
    pendingRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
    pendingCount: pending.length
  };
}

export function computeCustomers(orders: readonly Order[]): CustomerRecord[] {
  const customers = new Map<string, CustomerRecord>();

  orders.forEach((order) => {
    const phone = order.customerPhone.trim();
    if (!phone) return;

    const existing = customers.get(phone);
    if (existing) {
      existing.orderCount += 1;
      existing.totalSpend += order.totalAmount;
      existing.isReturning = true;
    } else {
      customers.set(phone, {
        name: order.customerName,
        phone,
        orderCount: 1,
        totalSpend: order.totalAmount,
        isReturning: false
      });
    }
  });

  return Array.from(customers.values());
}

export function buildMorningBriefing(
  analytics: StoreAnalytics,
  products: readonly Product[],
  customOrders: readonly CustomOrder[],
  adminName: string | null = null
): string {
  const soldOut = products.filter((product) => product.stockCount === 0).length;
  const awaitingPrice = products.filter((product) => product.price === null).length;
  const ungraded = products.filter((product) => product.condition === 'ungraded').length;
  const representative = products.filter((product) => product.imageIsPlaceholder).length;
  const newRequests = customOrders.filter((request) => request.status === 'PENDING').length;

  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });

  const lines = [
    `${adminName ? `Welcome, ${adminName}. ` : ''}Assalamu alaykum. Daily report for ${SHOP.name}, ${date}:`,
    `- Verified sales: ${formatNaira(analytics.totalRevenue)}.`,
    analytics.pendingCount > 0
      ? `- Awaiting payment: ${analytics.pendingCount} order(s) worth ${formatNaira(analytics.pendingRevenue)}.`
      : '- Awaiting payment: no orders pending.'
  ];

  if (newRequests > 0) lines.push(`- New custom requests: ${newRequests}.`);
  if (soldOut > 0) lines.push(`- Sold out: ${soldOut} listing(s).`);
  if (awaitingPrice > 0) lines.push(`- Listings without a price: ${awaitingPrice}.`);
  if (ungraded > 0) lines.push(`- Listings not yet graded: ${ungraded}.`);
  if (representative > 0) {
    lines.push(`- Listings still using a representative image: ${representative}.`);
  }

  return lines.join('\n');
}