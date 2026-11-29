import { CATALOG } from '../data/catalog';
import type {
  CustomOrder,
  Expense,
  NewCustomOrder,
  Order,
  Product,
  ProductOverride,
} from '../types';
import { formatNaira } from './format';
import { SHOP } from './policy';

const CUSTOM_PRODUCTS_KEY = 'assalafi_admin_custom_products';
const PRODUCT_OVERRIDES_KEY = 'assalafi_product_overrides';
const ORDERS_KEY = 'assalafi_store_orders';
const CUSTOM_ORDERS_KEY = 'assalafi_store_custom_orders';
const EXPENSES_KEY = 'assalafi_store_expenses';
const TELEMETRY_KEY = 'assalafi_telemetry_logs';
const TELEMETRY_LIMIT = 100;
const INVOICE_COUNTER_KEY = 'assalafi_invoice_counter';
const CLOUD_PRODUCTS_KEY = 'assalafi_cloud_products';

/** First invoice number issued when none has been recorded yet. */
const FIRST_INVOICE_NUMBER = 11;

/** Fired on window whenever products or overrides change. */
export const INVENTORY_EVENT = 'assalafi_inventory_updated';

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return null;
  }
}

function readList<T>(key: string): T[] {
  const parsed = readJson(key);
  return Array.isArray(parsed) ? (parsed as T[]) : [];
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error saving ${key}:`, error);
    return false;
  }
}

function writeInventoryKey(key: string, value: unknown): void {
  if (writeJson(key, value)) {
    window.dispatchEvent(new Event(INVENTORY_EVENT));
  }
}

/** Rejects entries saved by the legacy product model, which cannot render. */
function isStoredProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.listedAt === 'string' &&
    typeof candidate.isRare === 'boolean' &&
    Array.isArray(candidate.specs) &&
    Array.isArray(candidate.images)
  );
}

// ---------------------------------------------------------------------------
// Products: shipped catalogue + admin-added products, with overrides on top
// ---------------------------------------------------------------------------

export const getCustomProducts = (): Product[] =>
  readList<unknown>(CUSTOM_PRODUCTS_KEY).filter(isStoredProduct);

export const getProductOverrides = (): Record<string, ProductOverride> => {
  const parsed = readJson(PRODUCT_OVERRIDES_KEY);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  return parsed as Record<string, ProductOverride>;
};

const applyOverride = (
  product: Product,
  overrides: Record<string, ProductOverride>,
): Product => {
  const override = overrides[product.id];
  return override ? { ...product, ...override } : product;
};

/** Products last fetched from Supabase. Empty until the first successful fetch. */
export const getCloudProducts = (): Product[] =>
  readList<unknown>(CLOUD_PRODUCTS_KEY).filter(isStoredProduct);

/** Replaces the cached cloud products and tells the storefront to re-render. */
export const setCloudProducts = (products: readonly Product[]): void => {
  writeInventoryKey(CLOUD_PRODUCTS_KEY, products);
};

export const getProducts = (): Product[] => {
  const cloud = getCloudProducts();
  if (cloud.length > 0) {
    return cloud;
  }
  const overrides = getProductOverrides();
  const shippedIds = new Set(CATALOG.map((product) => product.id));
  const custom = getCustomProducts().filter((product) => !shippedIds.has(product.id));
  return [...custom, ...CATALOG].map((product) => applyOverride(product, overrides));
};

/** Replaces the stored override for one product. An empty override removes it. */
export const setProductOverride = (
  productId: string,
  override: ProductOverride,
): Product[] => {
  const overrides = { ...getProductOverrides() };
  if (Object.keys(override).length === 0) {
    delete overrides[productId];
  } else {
    overrides[productId] = override;
  }
  writeInventoryKey(PRODUCT_OVERRIDES_KEY, overrides);
  return getProducts();
};

/** Adds an admin-uploaded product at the top of the catalogue. */
export const addProduct = (product: Product): Product[] => {
  const others = getCustomProducts().filter((existing) => existing.id !== product.id);
  writeInventoryKey(CUSTOM_PRODUCTS_KEY, [product, ...others]);
  return getProducts();
};

/** Removes an admin-uploaded product and any override stored for it. */
export const deleteProduct = (productId: string): Product[] => {
  const remaining = getCustomProducts().filter((product) => product.id !== productId);
  writeInventoryKey(CUSTOM_PRODUCTS_KEY, remaining);
  const overrides = { ...getProductOverrides() };
  if (productId in overrides) {
    delete overrides[productId];
    writeInventoryKey(PRODUCT_OVERRIDES_KEY, overrides);
  }
  return getProducts();
};

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const getOrders = (): Order[] => readList<Order>(ORDERS_KEY);

export const saveOrders = (orders: Order[]): void => {
  writeJson(ORDERS_KEY, orders);
};

export const addOrder = (order: Order): void => {
  saveOrders([order, ...getOrders().filter((existing) => existing.id !== order.id)]);
};

export const updateOrderStatus = (orderId: string, status: Order['status']): void => {
  saveOrders(
    getOrders().map((order) => (order.id === orderId ? { ...order, status } : order)),
  );
};

export const getOrderById = (orderId: string): Order | undefined =>
  getOrders().find((order) => order.id === orderId);

// ---------------------------------------------------------------------------
// Invoice numbers
// ---------------------------------------------------------------------------

/** Last invoice number issued; never lower than the number before the first. */
const readLastInvoiceNumber = (): number => {
  const stored = readJson(INVOICE_COUNTER_KEY);
  const last = typeof stored === 'number' && Number.isInteger(stored) ? stored : 0;
  return Math.max(last, FIRST_INVOICE_NUMBER - 1);
};

const formatInvoiceNumber = (value: number): string => String(value).padStart(3, '0');

/** The number the next receipt will carry. Reading it does not use it up. */
export const peekNextInvoiceNumber = (): string =>
  formatInvoiceNumber(readLastInvoiceNumber() + 1);

/**
 * Saves the invoice number on the order. A purely numeric number moves the
 * counter forward when it is ahead of it, so a hand-typed number is never
 * issued twice. Recording the same number again changes nothing.
 */
export const recordInvoiceNumber = (orderId: string, invoiceNumber: string): void => {
  const trimmed = invoiceNumber.trim();
  if (!trimmed) return;

  if (/^\d+$/.test(trimmed)) {
    const issued = Number(trimmed);
    if (issued > readLastInvoiceNumber()) writeJson(INVOICE_COUNTER_KEY, issued);
  }

  saveOrders(
    getOrders().map((order) =>
      order.id === orderId ? { ...order, receiptNumber: trimmed } : order,
    ),
  );
};

// ---------------------------------------------------------------------------
// Custom procurement requests
// ---------------------------------------------------------------------------

export const getCustomOrders = (): CustomOrder[] => readList<CustomOrder>(CUSTOM_ORDERS_KEY);

export const saveCustomOrders = (orders: CustomOrder[]): void => {
  writeJson(CUSTOM_ORDERS_KEY, orders);
};

/** Adds the id, status and date to a submitted request, saves it and returns it. */
export const addCustomOrder = (input: NewCustomOrder): CustomOrder => {
  const order: CustomOrder = {
    ...input,
    id: `custom-order-${Date.now()}`,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };
  saveCustomOrders([order, ...getCustomOrders()]);
  return order;
};

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

export const getExpenses = (): Expense[] => readList<Expense>(EXPENSES_KEY);

export const saveExpenses = (expenses: Expense[]): void => {
  writeJson(EXPENSES_KEY, expenses);
};

export const addExpense = (expense: Omit<Expense, 'id'>): void => {
  saveExpenses([{ ...expense, id: `exp-${Date.now()}` }, ...getExpenses()]);
};

export const deleteExpense = (id: string): void => {
  saveExpenses(getExpenses().filter((expense) => expense.id !== id));
};

// ---------------------------------------------------------------------------
// Analytics and customer records
// ---------------------------------------------------------------------------

export const getStoreAnalytics = () => {
  const orders = getOrders();

  const totalRevenue = orders
    .filter((order) => order.status === 'VERIFIED_PAID' || order.status === 'DISPATCHED')
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const pending = orders.filter((order) => order.status === 'PENDING_PAYMENT');
  const pendingRevenue = pending.reduce((sum, order) => sum + order.totalAmount, 0);

  const totalExpenses = getExpenses().reduce((sum, expense) => sum + expense.amount, 0);

  return {
    totalRevenue,
    pendingRevenue,
    totalExpenses,
    netProfit: totalRevenue - totalExpenses,
    pendingCount: pending.length,
  };
};

interface CustomerRecord {
  name: string;
  phone: string;
  orderCount: number;
  totalSpend: number;
  isReturning: boolean;
}

export const getCustomerCRM = (): CustomerRecord[] => {
  const customers = new Map<string, CustomerRecord>();

  getOrders().forEach((order) => {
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
        isReturning: false,
      });
    }
  });

  return Array.from(customers.values());
};

export const generateMorningBriefing = (): string => {
  const analytics = getStoreAnalytics();
  const products = getProducts();

  const soldOut = products.filter((product) => product.stockCount === 0).length;
  const awaitingPrice = products.filter((product) => product.price === null).length;
  const ungraded = products.filter((product) => product.condition === 'ungraded').length;
  const representative = products.filter((product) => product.imageIsPlaceholder).length;

  const date = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const lines = [
    `Assalamu alaykum. Daily report for ${SHOP.name}, ${date}:`,
    `- Verified sales: ${formatNaira(analytics.totalRevenue)}.`,
    analytics.pendingCount > 0
      ? `- Awaiting payment: ${analytics.pendingCount} order(s) worth ${formatNaira(analytics.pendingRevenue)}.`
      : '- Awaiting payment: no orders pending.',
  ];

  if (soldOut > 0) lines.push(`- Sold out: ${soldOut} listing(s).`);
  if (awaitingPrice > 0) lines.push(`- Listings without a price: ${awaitingPrice}.`);
  if (ungraded > 0) lines.push(`- Listings not yet graded: ${ungraded}.`);
  if (representative > 0) {
    lines.push(`- Listings still using a representative image: ${representative}.`);
  }

  return lines.join('\n');
};

// ---------------------------------------------------------------------------
// Telemetry
// ---------------------------------------------------------------------------

export const logTelemetry = (event: string, meta?: unknown): void => {
  const previous = readJson(TELEMETRY_KEY);
  const logs = Array.isArray(previous) ? previous : [];
  const entry = { event, meta, timestamp: new Date().toISOString() };
  writeJson(TELEMETRY_KEY, [entry, ...logs].slice(0, TELEMETRY_LIMIT));
};

/** Kept so older imports of the `storage` object keep working. */
export const storage = {
  getProducts,
  getProductOverrides,
  setProductOverride,
  addProduct,
  deleteProduct,
  getOrders,
  saveOrders,
  addOrder,
  updateOrderStatus,
  getOrderById,
  peekNextInvoiceNumber,
  recordInvoiceNumber,
  getCustomOrders,
  saveCustomOrders,
  addCustomOrder,
  getExpenses,
  saveExpenses,
  addExpense,
  deleteExpense,
  getStoreAnalytics,
  getCustomerCRM,
  generateMorningBriefing,
  logTelemetry,
};