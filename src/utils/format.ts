export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export const SUPPORTED_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'INR',
  'CAD',
  'AUD',
  'CHF',
  'SGD',
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_FINANCE_CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Bills',
  'Health',
  'Fun',
  'Other',
  'Salary',
] as const;

/**
 * Formats integer minor units (cents) into a localized currency display string.
 */
export function formatCurrencyCents(
  amountCents: number,
  currency: CurrencyCode = 'USD',
): string {
  const major = amountCents / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

/**
 * Parses a decimal string (e.g. "12.50") into integer minor units (cents = 1250).
 * Returns null when invalid or negative.
 */
export function parseMajorInputToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const [wholePart, fracPart = ''] = cleaned.split('.');
  const whole = Number.parseInt(wholePart, 10);
  const frac = Number.parseInt(fracPart.padEnd(2, '0'), 10);
  if (!Number.isFinite(whole) || !Number.isFinite(frac)) {
    return null;
  }
  const cents = whole * 100 + frac;
  return Number.isSafeInteger(cents) ? cents : null;
}

export function centsToMajorInputString(amountCents: number): string {
  return (amountCents / 100).toFixed(2);
}
