/**
 * Single source of truth for the shop's contact details and for every
 * warranty, return, swap and disclosure statement shown to customers.
 * Pages, receipts and the FAQ read from here, so the numbers cannot drift.
 */

// ---------------------------------------------------------------------------
// Shop details
// ---------------------------------------------------------------------------

export const SHOP = {
  name: 'As-salafi Gadgets Limited',
  address: 'Opposite Kaduna Golf Club, Kaduna State',
  url: 'https://assalafigadgets.shop',
  phoneDisplay: '09073702708',
  email: 'asalafigadgets@gmail.com',
  /** International format, digits only. */
  whatsappNumber: '2349073702708',
} as const;

// ---------------------------------------------------------------------------
// Warranty (signed document): defects, laptops only
// ---------------------------------------------------------------------------

export const WARRANTY_DAYS = 14;

export const WARRANTY_TERMS: readonly string[] = [
  `Every laptop is covered for ${WARRANTY_DAYS} days from the purchase date on the receipt.`,
  'Cover is against defects in materials and workmanship under normal use.',
  'At its sole discretion, the shop repairs the unit or replaces it with a comparable one.',
  'The laptop must be returned with proof of purchase.',
  `All claims must be made within the ${WARRANTY_DAYS} days.`,
  'The warranty is non-transferable and is the sole remedy for defects.',
  'The shop is not liable for consequential or incidental damages.',
];

export const WARRANTY_EXCLUSIONS: readonly string[] = [
  'Misuse or abuse',
  'Unauthorised modifications',
  'Accidents',
  'Liquid damage',
  'Normal wear',
  'Software issues, including viruses and operating system malfunctions',
];

// ---------------------------------------------------------------------------
// Returns (printed on the shop's paper receipt)
// ---------------------------------------------------------------------------

export const RETURN_DAYS = 3;

export const RETURN_TERMS: readonly string[] = [
  `Items sold are refundable only within ${RETURN_DAYS} days after purchase.`,
  'The warranty sticker on the item must not have been tampered with.',
];

// ---------------------------------------------------------------------------
// Pre-orders
// ---------------------------------------------------------------------------

export const PRE_ORDER_TERMS: readonly string[] = [
  'Pre-ordered items are not covered by the warranty.',
  'Damage and repair costs for a defective pre-ordered item are shared equally, 50:50, between the shop and the customer.',
];

// ---------------------------------------------------------------------------
// Swaps for returning customers
// ---------------------------------------------------------------------------

export const SWAP_NOTE =
  'Swaps are offered to returning customers at the shop\u2019s discretion, and the shop may decline.';

export const SWAP_CONDITIONS: readonly string[] = [
  'The laptop being swapped must have been bought at the shop within the last six months, with its receipt.',
  'It must be in close to perfect condition and working order, and must not have been repaired before. Routine maintenance does not count as a repair.',
  'A swap is only to a higher specification or version.',
  'The shop must agree to an offer, which is non-negotiable.',
];

// ---------------------------------------------------------------------------
// Disclosures about used items
// ---------------------------------------------------------------------------

export const DISCLOSURES: readonly string[] = [
  'Used items may show slight signs of use, such as fine scratches, small bumps or peeling paint. Photos cannot capture everything.',
  'Batteries are mostly below their original design capacity, and gaming laptops are not known for long battery life.',
  'Minor screen defects are possible, especially on older models: an ageing screen with purplish edges, bright spots or a few dead pixels.',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Builds a wa.me link, optionally with a prefilled message. */
export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${SHOP.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}