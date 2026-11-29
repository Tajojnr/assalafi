const NIGERIA_COUNTRY_CODE = '234';
const MIN_PHONE_DIGITS = 10;

/**
 * Converts a phone number typed by a customer into the digits-only,
 * country-code form that wa.me links need. Returns null if it cannot be
 * a real number. Local Nigerian numbers (leading 0, 11 digits) get 234.
 */
export function toWhatsappNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length < MIN_PHONE_DIGITS) {
    return null;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `${NIGERIA_COUNTRY_CODE}${digits.slice(1)}`;
  }
  return digits;
}

/** A wa.me chat link to a customer, or null when the number is unusable. */
export function customerWhatsappUrl(phone: string, message?: string): string | null {
  const number = toWhatsappNumber(phone);
  if (number === null) {
    return null;
  }
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}