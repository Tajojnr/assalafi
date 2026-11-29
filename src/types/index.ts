export type AvatarState =
  | 'waving'
  | 'thinking'
  | 'explaining'
  | 'excited'
  | 'concern'
  | 'approved';

export type ProductCategory =
  | 'gaming_laptops'
  | 'laptops'
  | 'iphones'
  | 'samsung'
  | 'gaming_phones'
  | 'consoles_vr'
  | 'mice'
  | 'headsets'
  | 'earbuds'
  | 'laptop_stands'
  | 'coolers'
  | 'workspace'
  | 'power'
  | 'setups';

/** What the storefront filter bar can select. */
export type CategoryFilter = ProductCategory | 'all';

/** Graphics generation, used as a filter on gaming laptops. */
export type GpuSeries = 'rtx_40' | 'rtx_30' | 'rtx_20' | 'gtx';

/** 'ungraded' is the default until the admin inspects a unit and grades it. */
export type ProductCondition =
  | 'new'
  | 'open_box'
  | 'used_excellent'
  | 'used_good'
  | 'used_fair'
  | 'ungraded';

/** One row of the "Item specifics" table. */
export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  gpuSeries?: GpuSeries;
  /** null = "Price on request" (enquire on WhatsApp, cannot be added to cart). */
  price: number | null;
  originalPrice?: number;
  condition: ProductCondition;
  specs: ProductSpec[];
  /** false = specs not yet verified by the shop; the UI says "Full specs on request". */
  specsConfirmed: boolean;
  /** null = not tracked yet ("Check availability"); 0 = sold out. */
  stockCount: number | null;
  /** Pre-order units carry no warranty (see warranty policy). */
  isPreOrder: boolean;
  /** Shown in the Rare Finds collection. */
  isRare: boolean;
  /** First entry is the primary image. */
  images: string[];
  /** true = stand-in photo; the UI labels it "Representative image". */
  imageIsPlaceholder: boolean;
  description?: string;
  /** ISO date, used for the "Newly listed" sort. */
  listedAt: string;
}

/** Admin edits are stored as partial overrides on top of a product. */
export type ProductOverride = Partial<Omit<Product, 'id'>>;

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'VERIFIED_PAID'
  | 'DISPATCHED'
  | 'CANCELLED';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  items: CartItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  receiptNumber?: string;
}

export type CustomOrderStatus = 'PENDING' | 'CONTACTED' | 'FULFILLED';

export interface CustomOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  deviceRequested: string;
  targetSpecs: string;
  budgetNaira: number;
  status: CustomOrderStatus;
  createdAt: string;
}

/** What the request form submits; id, status and date are added on save. */
export type NewCustomOrder = Omit<CustomOrder, 'id' | 'status' | 'createdAt'>;

export type ExpenseCategory =
  | 'waybill'
  | 'procurement'
  | 'shop_bills'
  | 'packaging'
  | 'other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
}

export interface TelemetryLog {
  id: string;
  eventType:
    | 'STORE_VISIT'
    | 'PWA_INSTALL'
    | 'SPEC_MATCHER_USED'
    | 'ORDER_INITIATED';
  timestamp: string;
}