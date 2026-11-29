import { createClient } from '@supabase/supabase-js';
import { CATALOG } from '../data/catalog';
import type {
  CartItem,
  CustomOrder,
  CustomOrderStatus,
  Expense,
  ExpenseCategory,
  GpuSeries,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  ProductCondition,
  ProductSpec,
} from '../types';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://your-project-ref.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key-here';

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    !SUPABASE_URL.includes('your-project-ref') &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes('your-anon-key'),
);

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Row shapes (snake_case, as stored in Postgres)
// ---------------------------------------------------------------------------

interface ProductRow {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  gpu_series: GpuSeries | null;
  price: number | null;
  original_price: number | null;
  condition: ProductCondition;
  specs: ProductSpec[];
  specs_confirmed: boolean;
  stock_count: number | null;
  is_pre_order: boolean;
  is_rare: boolean;
  images: string[];
  image_is_placeholder: boolean;
  description: string | null;
  listed_at: string;
}

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: CartItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  receipt_number: string | null;
}

interface CustomOrderRow {
  id: string;
  customer_name: string;
  customer_phone: string;
  device_requested: string;
  target_specs: string;
  budget_naira: number;
  status: CustomOrderStatus;
  created_at: string;
}

interface ExpenseRow {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
}

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

const productToRow = (product: Product): ProductRow => ({
  id: product.id,
  name: product.name,
  brand: product.brand,
  category: product.category,
  gpu_series: product.gpuSeries ?? null,
  price: product.price,
  original_price: product.originalPrice ?? null,
  condition: product.condition,
  specs: product.specs,
  specs_confirmed: product.specsConfirmed,
  stock_count: product.stockCount,
  is_pre_order: product.isPreOrder,
  is_rare: product.isRare,
  images: product.images,
  image_is_placeholder: product.imageIsPlaceholder,
  description: product.description ?? null,
  listed_at: product.listedAt,
});

const rowToProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name,
  brand: row.brand,
  category: row.category,
  gpuSeries: row.gpu_series ?? undefined,
  price: row.price,
  originalPrice: row.original_price ?? undefined,
  condition: row.condition,
  specs: Array.isArray(row.specs) ? row.specs : [],
  specsConfirmed: row.specs_confirmed,
  stockCount: row.stock_count,
  isPreOrder: row.is_pre_order,
  isRare: row.is_rare,
  images: Array.isArray(row.images) ? row.images : [],
  imageIsPlaceholder: row.image_is_placeholder,
  description: row.description ?? undefined,
  listedAt: row.listed_at,
});

const rowToOrder = (row: OrderRow): Order => ({
  id: row.id,
  orderNumber: row.order_number,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  deliveryAddress: row.delivery_address,
  items: row.items,
  totalAmount: row.total_amount,
  status: row.status,
  createdAt: row.created_at,
  receiptNumber: row.receipt_number ?? undefined,
});

const rowToCustomOrder = (row: CustomOrderRow): CustomOrder => ({
  id: row.id,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  deviceRequested: row.device_requested,
  targetSpecs: row.target_specs,
  budgetNaira: row.budget_naira,
  status: row.status,
  createdAt: row.created_at,
});

const rowToExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  title: row.title,
  category: row.category,
  amount: row.amount,
  date: row.date,
});

// ---------------------------------------------------------------------------
// Shared request helpers
// ---------------------------------------------------------------------------

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error as { message: unknown };
    if (typeof message === 'string') return message;
  }
  return 'Unknown error';
}

async function succeeded(
  request: PromiseLike<{ error: { message: string } | null }>,
  context: string,
): Promise<boolean> {
  try {
    const { error } = await request;
    if (error) {
      console.error(`${context}:`, error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`${context}:`, errorMessage(error));
    return false;
  }
}

async function fetchRows<T>(table: string, orderColumn: string): Promise<T[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderColumn, { ascending: false });
    if (error || !data) {
      console.warn(`Could not fetch ${table}:`, error?.message ?? 'no data');
      return null;
    }
    return data as T[];
  } catch (error) {
    console.error(`Could not fetch ${table}:`, errorMessage(error));
    return null;
  }
}

export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
}> {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      message: 'Supabase credentials are not configured in .env. Using local browser storage.',
    };
  }
  try {
    const { data, error } = await supabase.from('products').select('id').limit(1);
    if (error) throw error;
    return {
      success: true,
      message: `Connected to Supabase (${data?.length ?? 0} sample rows checked).`,
    };
  } catch (error) {
    return { success: false, message: errorMessage(error) };
  }
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

/** Writes the given products, or the whole shipped catalogue, to Supabase. */
export async function seedProductsToDB(
  products: Product[] = CATALOG,
): Promise<{ count: number; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { count: 0, error: 'Supabase is not configured' };
  }
  try {
    const payload = products.map(productToRow);
    const { error } = await supabase.from('products').upsert(payload, { onConflict: 'id' });
    if (error) {
      console.error('Supabase seed error:', error.message);
      return { count: 0, error: error.message };
    }
    return { count: payload.length, error: null };
  } catch (error) {
    console.error('Supabase seed failed:', errorMessage(error));
    return { count: 0, error: errorMessage(error) };
  }
}

export const seedDatabase = seedProductsToDB;

export async function fetchProductsFromDB(): Promise<Product[] | null> {
  const rows = await fetchRows<ProductRow>('products', 'listed_at');
  return rows ? rows.map(rowToProduct) : null;
}

export const fetchLiveProducts = fetchProductsFromDB;

export async function insertProductToDB(product: Product): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  return succeeded(
    supabase.from('products').upsert(productToRow(product), { onConflict: 'id' }),
    'Error saving product',
  );
}

export const updateProductInDB = insertProductToDB;
export const upsertLiveProduct = insertProductToDB;

export async function deleteProductFromDB(productId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  return succeeded(
    supabase.from('products').delete().eq('id', productId),
    'Error deleting product',
  );
}

export const deleteLiveProduct = deleteProductFromDB;

// ---------------------------------------------------------------------------
// Product photos (Supabase Storage)
// ---------------------------------------------------------------------------

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'photo';
  return extension ? `${slug}.${extension}` : slug;
}

/** Uploads one admin photo and returns its public URL. Never stores base64. */
export async function uploadProductImage(file: File, productId: string): Promise<UploadResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: 'Photo upload needs Supabase to be configured.' };
  }
  if (!file.type.startsWith('image/')) {
    return { ok: false, message: 'Choose an image file.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: 'Image is larger than 5 MB.' };
  }

  const path = `${productId}/${Date.now()}-${safeFileName(file.name)}`;
  try {
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) return { ok: false, message: error.message };
    const { data } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path);
    return { ok: true, url: data.publicUrl };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export async function fetchOrdersFromDB(): Promise<Order[] | null> {
  const rows = await fetchRows<OrderRow>('orders', 'created_at');
  return rows ? rows.map(rowToOrder) : null;
}

export const fetchLiveOrders = fetchOrdersFromDB;

export async function insertOrderToDB(order: Order): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const row: OrderRow = {
    id: order.id,
    order_number: order.orderNumber,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    delivery_address: order.deliveryAddress,
    items: order.items,
    total_amount: order.totalAmount,
    status: order.status,
    created_at: order.createdAt,
    receipt_number: order.receiptNumber ?? null,
  };
  return succeeded(supabase.from('orders').insert(row), 'Error saving order');
}

export const insertLiveOrder = insertOrderToDB;

export async function updateOrderStatusInDB(
  orderId: string,
  status: Order['status'],
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  return succeeded(
    supabase.from('orders').update({ status }).eq('id', orderId),
    'Error updating order status',
  );
}

export const updateLiveOrderStatus = updateOrderStatusInDB;

// ---------------------------------------------------------------------------
// Custom procurement requests
// ---------------------------------------------------------------------------

export async function fetchCustomOrdersFromDB(): Promise<CustomOrder[] | null> {
  const rows = await fetchRows<CustomOrderRow>('custom_orders', 'created_at');
  return rows ? rows.map(rowToCustomOrder) : null;
}

export const fetchLiveCustomOrders = fetchCustomOrdersFromDB;

export async function insertCustomOrderToDB(order: CustomOrder): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const row: CustomOrderRow = {
    id: order.id,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    device_requested: order.deviceRequested,
    target_specs: order.targetSpecs,
    budget_naira: order.budgetNaira,
    status: order.status,
    created_at: order.createdAt,
  };
  return succeeded(supabase.from('custom_orders').insert(row), 'Error saving custom order');
}

export const insertLiveCustomOrder = insertCustomOrderToDB;

export async function updateCustomOrderStatusInDB(
  customOrderId: string,
  status: CustomOrder['status'],
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  return succeeded(
    supabase.from('custom_orders').update({ status }).eq('id', customOrderId),
    'Error updating custom order status',
  );
}

export const updateLiveCustomOrderStatus = updateCustomOrderStatusInDB;

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------

export async function fetchExpensesFromDB(): Promise<Expense[] | null> {
  const rows = await fetchRows<ExpenseRow>('expenses', 'date');
  return rows ? rows.map(rowToExpense) : null;
}

export const fetchLiveExpenses = fetchExpensesFromDB;

export async function insertExpenseToDB(expense: Expense): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const row: ExpenseRow = {
    id: expense.id,
    title: expense.title,
    category: expense.category,
    amount: expense.amount,
    date: expense.date,
  };
  return succeeded(supabase.from('expenses').insert(row), 'Error saving expense');
}

export const insertLiveExpense = insertExpenseToDB;

export async function deleteExpenseFromDB(expenseId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  return succeeded(
    supabase.from('expenses').delete().eq('id', expenseId),
    'Error deleting expense',
  );
}

export const deleteLiveExpense = deleteExpenseFromDB;

export default {
  supabase,
  isSupabaseConfigured,
  testSupabaseConnection,
  seedProductsToDB,
  seedDatabase,
  fetchProductsFromDB,
  fetchLiveProducts,
  insertProductToDB,
  upsertLiveProduct,
  updateProductInDB,
  deleteProductFromDB,
  deleteLiveProduct,
  uploadProductImage,
  fetchOrdersFromDB,
  fetchLiveOrders,
  insertOrderToDB,
  insertLiveOrder,
  updateOrderStatusInDB,
  updateLiveOrderStatus,
  fetchCustomOrdersFromDB,
  fetchLiveCustomOrders,
  insertCustomOrderToDB,
  insertLiveCustomOrder,
  updateCustomOrderStatusInDB,
  updateLiveCustomOrderStatus,
  fetchExpensesFromDB,
  fetchLiveExpenses,
  insertExpenseToDB,
  insertLiveExpense,
  deleteExpenseFromDB,
  deleteLiveExpense,
};