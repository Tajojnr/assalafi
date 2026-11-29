import type { Order, Product } from '../types';
import { CONDITION_LABELS, formatNaira } from './format';
import { RETURN_TERMS, SHOP, WARRANTY_DAYS } from './policy';

export const PAYMENT_TYPES = ['Transfer', 'Cash', 'POS', 'Card'] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

export interface ReceiptItem {
  id: string;
  description: string;
  specs: string;
  /** Typed in by the seller from the unit itself. Never generated. */
  serialNumber: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ReceiptData {
  invoiceNumber: string;
  issueDate: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  sellerName: string;
  paymentType: PaymentType;
  paymentDate: string;
  items: ReceiptItem[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  /** Warranty and pre-order lines printed on the receipt. */
  terms: string[];
}

/** Formats a date as DD/MM/YYYY, falling back to today when missing or invalid. */
export function formatReceiptDate(dateString?: string): string {
  const parsed = dateString ? new Date(dateString) : new Date();
  const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Condition and spec rows. Specs are printed only when the shop has confirmed them. */
function describeProduct(product: Product): string {
  const parts: string[] = [];
  if (product.condition !== 'ungraded') parts.push(CONDITION_LABELS[product.condition]);
  if (product.specsConfirmed) {
    parts.push(...product.specs.map((row) => `${row.label}: ${row.value}`));
  }
  return parts.join(' | ');
}

/**
 * Builds an editable receipt from an order. The invoice number starts as the
 * saved receipt number, or the order number; the seller and serial numbers
 * start empty because only the shop knows them.
 */
export function orderToReceiptData(order: Order): ReceiptData {
  const items: ReceiptItem[] = order.items.map(({ product, quantity }) => {
    const unitPrice = product.price ?? 0;
    return {
      id: product.id,
      description: product.name,
      specs: describeProduct(product),
      serialNumber: '',
      qty: quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const issueDate = formatReceiptDate(order.createdAt);

  const terms = [
    ...RETURN_TERMS,
    `Warranty: ${WARRANTY_DAYS} days from the purchase date on this receipt, under the shop's warranty policy.`,
  ];
  if (order.items.some(({ product }) => product.isPreOrder)) {
    terms.push('Pre-ordered items on this receipt are not covered by the warranty.');
  }

  return {
    invoiceNumber: order.receiptNumber ?? order.orderNumber,
    issueDate,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    sellerName: '',
    paymentType: 'Transfer',
    paymentDate: issueDate,
    items,
    subtotal,
    discountAmount: Math.max(0, subtotal - order.totalAmount),
    totalAmount: order.totalAmount,
    terms,
  };
}

export function formatReceiptWhatsAppMessage(receipt: ReceiptData): string {
  const itemLines = receipt.items
    .map((item, index) => {
      const lines = [`${index + 1}. *${item.description}*`];
      if (item.serialNumber) lines.push(`   S/N: ${item.serialNumber}`);
      if (item.specs) lines.push(`   ${item.specs}`);
      lines.push(
        `   Qty: ${item.qty} x ${formatNaira(item.unitPrice)} = *${formatNaira(item.lineTotal)}*`,
      );
      return lines.join('\n');
    })
    .join('\n\n');

  const lines = [
    `*${SHOP.name.toUpperCase()}*`,
    'Receipt',
    '',
    `*Invoice:* ${receipt.invoiceNumber}`,
    `*Date:* ${receipt.issueDate}`,
    `*Sold to:* ${receipt.customerName}`,
    `*Seller:* ${receipt.sellerName || 'Not recorded'}`,
    `*Payment:* ${receipt.paymentType}, ${receipt.paymentDate}`,
    '',
    '*Items*',
    itemLines,
    '',
    `*Subtotal:* ${formatNaira(receipt.subtotal)}`,
  ];

  if (receipt.discountAmount > 0) {
    lines.push(`*Discount:* -${formatNaira(receipt.discountAmount)}`);
  }

  lines.push(
    `*Total:* ${formatNaira(receipt.totalAmount)}`,
    '',
    '*Terms*',
    ...receipt.terms.map((term) => `- ${term}`),
    '',
    `${SHOP.name}, ${SHOP.address}`,
    `Phone: ${SHOP.phoneDisplay}`,
    `Email: ${SHOP.email}`,
  );

  return lines.join('\n');
}

/** Digits in international Nigerian format, or null when the number is too short. */
function toInternational(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  if (digits.startsWith('234')) return digits;
  return `234${digits.replace(/^0/, '')}`;
}

/** Opens WhatsApp to the customer, or to the shop when the customer's number is unusable. */
export function createWhatsAppReceiptLink(
  receipt: ReceiptData,
  targetPhone?: string,
): string {
  const phone =
    toInternational(targetPhone || receipt.customerPhone) ?? SHOP.whatsappNumber;
  const message = formatReceiptWhatsAppMessage(receipt);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}