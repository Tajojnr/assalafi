import { useState } from 'react';
import { Check, Edit3, FileText, Printer, Send, X } from 'lucide-react';
import type { Order } from '../types';
import { formatNaira } from '../lib/format';
import { SHOP } from '../lib/policy';
import { peekNextInvoiceNumber, recordInvoiceNumber } from '../lib/storage';
import {
  PAYMENT_TYPES,
  createWhatsAppReceiptLink,
  orderToReceiptData,
  type PaymentType,
  type ReceiptData,
} from '../lib/receipt';

const LOGO_PRIMARY = '/assets/assalafy-logo.webp';
const LOGO_FALLBACK = '/assets/assalafy-mark.webp';
const MIN_GRID_ROWS = 8;

const INPUT_CLASS =
  'w-full rounded-lg border border-gunmetal-700 bg-gunmetal-800 px-2.5 py-1.5 text-titanium-100';
const LABEL_CLASS = 'mb-1 block text-[10px] uppercase text-titanium-400';

interface ReceiptModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

/** Swaps to the fallback logo once, so a missing fallback cannot loop. */
function swapToFallbackLogo(event: { currentTarget: HTMLImageElement }): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = 'true';
  image.src = LOGO_FALLBACK;
}

function isPaymentType(value: string): value is PaymentType {
  return PAYMENT_TYPES.some((type) => type === value);
}

interface EditFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

function EditField({ label, value, onChange, placeholder }: EditFieldProps) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
    </label>
  );
}

interface ReceiptDialogProps {
  order: Order;
  onClose: () => void;
}

function ReceiptDialog({ order, onClose }: ReceiptDialogProps) {
  const [receipt, setReceipt] = useState<ReceiptData>(() => {
    const data = orderToReceiptData(order);
    return order.receiptNumber
      ? data
      : { ...data, invoiceNumber: peekNextInvoiceNumber() };
  });
  const [isEditing, setIsEditing] = useState(false);

  const updateField = <K extends keyof ReceiptData>(key: K, value: ReceiptData[K]) => {
    setReceipt((current) => ({ ...current, [key]: value }));
  };

  const handlePaymentTypeChange = (value: string) => {
    if (isPaymentType(value)) updateField('paymentType', value);
  };

  const handleDiscountChange = (value: string) => {
    setReceipt((current) => {
      const discount = Math.min(Math.max(Number(value) || 0, 0), current.subtotal);
      return {
        ...current,
        discountAmount: discount,
        totalAmount: current.subtotal - discount,
      };
    });
  };

  const handleSerialChange = (itemId: string, serialNumber: string) => {
    setReceipt((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === itemId ? { ...item, serialNumber } : item,
      ),
    }));
  };

  const handlePrint = () => {
    recordInvoiceNumber(order.id, receipt.invoiceNumber);
    window.print();
  };

  const handleWhatsAppShare = () => {
    recordInvoiceNumber(order.id, receipt.invoiceNumber);
    window.open(createWhatsAppReceiptLink(receipt), '_blank', 'noopener');
  };

  const emptyRowCount = Math.max(MIN_GRID_ROWS, receipt.items.length) - receipt.items.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gunmetal-950/85 p-2 backdrop-blur-md sm:p-4 print:static print:block print:overflow-visible print:bg-transparent print:p-0 print:backdrop-blur-none">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Receipt"
        className="no-scrollbar relative flex max-h-[95vh] w-full max-w-4xl flex-col overflow-y-auto rounded-3xl border border-gunmetal-700 bg-gunmetal-900 shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-none print:bg-white print:shadow-none"
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gunmetal-800 bg-gunmetal-900/95 p-4 backdrop-blur-md print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl border border-amber-glow/40 bg-amber-glow/20 p-2 text-amber-glow">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-titanium-100 sm:text-base">
                Receipt
              </h3>
              <p className="text-[11px] text-titanium-400">
                {receipt.invoiceNumber} - {receipt.customerName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing((current) => !current)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                isEditing
                  ? 'border-amber-glow bg-amber-glow text-gunmetal-950'
                  : 'border-gunmetal-700 bg-gunmetal-800 text-titanium-300 hover:text-titanium-100'
              }`}
            >
              {isEditing ? <Check className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
              <span>{isEditing ? 'Finish editing' : 'Edit fields'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-amber-glow px-3.5 py-1.5 text-xs font-bold uppercase text-gunmetal-950 transition-colors hover:bg-amber-hover"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print or save PDF</span>
            </button>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="flex items-center gap-1.5 rounded-xl bg-status-success px-3 py-1.5 text-xs font-bold uppercase text-gunmetal-950 transition-opacity hover:opacity-90"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-xl bg-gunmetal-800 p-2 text-titanium-400 transition-colors hover:text-titanium-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {isEditing && (
          <div className="grid grid-cols-1 gap-3 border-b border-gunmetal-700 bg-gunmetal-850 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4 print:hidden">
            <EditField
              label="Invoice number"
              value={receipt.invoiceNumber}
              onChange={(value) => updateField('invoiceNumber', value)}
            />
            <EditField
              label="Date"
              value={receipt.issueDate}
              placeholder="DD/MM/YYYY"
              onChange={(value) => updateField('issueDate', value)}
            />
            <EditField
              label="Customer name"
              value={receipt.customerName}
              onChange={(value) => updateField('customerName', value)}
            />
            <EditField
              label="Customer phone"
              value={receipt.customerPhone}
              onChange={(value) => updateField('customerPhone', value)}
            />
            <EditField
              label="Seller"
              value={receipt.sellerName}
              onChange={(value) => updateField('sellerName', value)}
            />
            <label className="block">
              <span className={LABEL_CLASS}>Payment type</span>
              <select
                value={receipt.paymentType}
                onChange={(event) => handlePaymentTypeChange(event.target.value)}
                className={INPUT_CLASS}
              >
                {PAYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <EditField
              label="Date of payment"
              value={receipt.paymentDate}
              placeholder="DD/MM/YYYY"
              onChange={(value) => updateField('paymentDate', value)}
            />
            <label className="block">
              <span className={LABEL_CLASS}>Discount (naira)</span>
              <input
                type="number"
                min={0}
                max={receipt.subtotal}
                value={receipt.discountAmount}
                onChange={(event) => handleDiscountChange(event.target.value)}
                className={INPUT_CLASS}
              />
            </label>

            {receipt.items.map((item) => (
              <div key={item.id} className="sm:col-span-2 lg:col-span-4">
                <EditField
                  label={`Serial number: ${item.description}`}
                  value={item.serialNumber}
                  placeholder="Typed from the unit"
                  onChange={(value) => handleSerialChange(item.id, value)}
                />
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-center bg-gunmetal-950/50 p-4 sm:p-8 print:bg-white print:p-0">
          <div
            id="as-salafi-printable-receipt"
            className="relative w-full max-w-[780px] select-text border border-gray-300 bg-white p-6 font-sans text-black shadow-2xl sm:p-10 print:m-0 print:border-none print:p-8 print:shadow-none"
            style={{ minHeight: '1020px' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center">
                  <img
                    src={LOGO_PRIMARY}
                    alt="As-salafi Gadgets logo"
                    className="h-full w-full object-contain"
                    onError={swapToFallbackLogo}
                  />
                </div>
                <div>
                  <h1 className="font-serif text-2xl font-black uppercase leading-none tracking-widest text-black">
                    AS-SALAFI
                  </h1>
                  <span className="block font-serif text-xs font-bold uppercase tracking-[0.25em] text-gray-800">
                    Gadgets
                  </span>
                </div>
              </div>

              <h2 className="text-3xl font-extrabold uppercase tracking-widest text-gray-900 sm:text-4xl">
                Receipt
              </h2>
            </div>

            <div className="mt-5 flex items-start justify-between gap-4">
              <p className="max-w-[300px] font-serif text-[13px] italic leading-snug text-gray-700">
                Your plug for sales of gaming laptops and other gadgets
              </p>
              <div className="space-y-0.5 text-right text-xs text-gray-900">
                <div>
                  <span className="font-semibold">Date:</span> {receipt.issueDate}
                </div>
                <div>
                  <span className="font-semibold">Invoice #:</span> {receipt.invoiceNumber}
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-start justify-between gap-6">
              <div className="w-full max-w-[420px] text-xs">
                <div className="grid grid-cols-[1.3fr_1fr_1fr] text-gray-800">
                  <span className="px-2 pb-1">Seller:</span>
                  <span className="px-2 pb-1">Payment type</span>
                  <span className="px-2 pb-1">Date of payment</span>
                </div>
                <div className="grid grid-cols-[1.3fr_1fr_1fr] border border-black">
                  <span className="min-h-[2rem] border-r border-black px-2 py-1.5">
                    {receipt.sellerName}
                  </span>
                  <span className="border-r border-black px-2 py-1.5">
                    {receipt.paymentType}
                  </span>
                  <span className="px-2 py-1.5">{receipt.paymentDate}</span>
                </div>
              </div>

              <div className="flex max-w-[260px] items-start gap-3 text-sm">
                <span className="text-gray-700">Sold to:</span>
                <span className="font-semibold uppercase leading-snug text-black">
                  {receipt.customerName}
                </span>
              </div>
            </div>

            <div className="relative mt-6">
              <div className="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center opacity-[0.07]">
                <img
                  src={LOGO_PRIMARY}
                  alt=""
                  className="h-80 w-80 object-contain grayscale"
                  onError={swapToFallbackLogo}
                />
              </div>

              <table className="relative z-10 w-full border-collapse border border-black text-xs">
                <thead>
                  <tr className="border-b border-black bg-gray-50/70 text-left font-bold">
                    <th className="w-[10%] border-r border-black p-2 text-center">Qty</th>
                    <th className="w-[54%] border-r border-black p-2">Description</th>
                    <th className="w-[18%] border-r border-black p-2 text-right">
                      Unit price
                    </th>
                    <th className="w-[18%] p-2 text-right">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item) => (
                    <tr key={item.id} className="border-b border-black font-medium">
                      <td className="border-r border-black p-2.5 text-center align-top font-bold">
                        {item.qty}
                      </td>
                      <td className="border-r border-black p-2.5 align-top">
                        <div className="font-bold uppercase text-black">{item.description}</div>
                        {item.serialNumber && (
                          <div className="mt-0.5 text-[11px] font-semibold text-gray-900">
                            S/N: {item.serialNumber}
                          </div>
                        )}
                        {item.specs && (
                          <div className="mt-0.5 text-[10px] font-normal text-gray-600">
                            {item.specs}
                          </div>
                        )}
                      </td>
                      <td className="border-r border-black p-2.5 text-right align-top font-mono">
                        {formatNaira(item.unitPrice)}
                      </td>
                      <td className="p-2.5 text-right align-top font-mono font-bold">
                        {formatNaira(item.lineTotal)}
                      </td>
                    </tr>
                  ))}

                  {Array.from({ length: emptyRowCount }, (_, index) => (
                    <tr key={`empty-${index}`} className="h-9 border-b border-black">
                      <td className="border-r border-black p-2" />
                      <td className="border-r border-black p-2" />
                      <td className="border-r border-black p-2" />
                      <td className="p-2" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-start justify-between gap-6 text-xs">
              <ul className="w-[58%] space-y-1 text-[11px] font-medium leading-snug text-gray-800">
                {receipt.terms.map((term) => (
                  <li key={term}>{term}</li>
                ))}
              </ul>

              <div className="w-[38%] space-y-1 font-mono">
                {receipt.discountAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-sm text-gray-900">Discount</span>
                    <span className="min-w-[48%] border border-black px-2 py-1.5 text-right">
                      {formatNaira(receipt.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-sans text-sm text-gray-900">Total</span>
                  <span className="min-w-[48%] border border-black px-2 py-1.5 text-right font-bold">
                    {formatNaira(receipt.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-10 space-y-1 text-center font-sans text-xs text-gray-800">
              <p className="py-0.5 text-sm font-bold italic text-black">
                Thank you for your business!
              </p>
              <p>
                {SHOP.name}, {SHOP.address}
              </p>
              <p>
                Phone: {SHOP.phoneDisplay} &nbsp; Email: {SHOP.email}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReceiptModal({ order, isOpen, onClose }: ReceiptModalProps) {
  if (!isOpen || !order) return null;
  return <ReceiptDialog key={order.id} order={order} onClose={onClose} />;
}