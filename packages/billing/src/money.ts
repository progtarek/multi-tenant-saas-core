/**
 * Money is ALWAYS stored and computed as integer minor units (fils).
 * KWD has 3 decimal places → 1 KWD = 1000 fils. Never use floats for storage.
 */
export const CURRENCY = 'KWD';
export const FILS_PER_KWD = 1000;

/** Format integer fils as a plain KWD amount, e.g. 9000 → "9.000". */
export function formatFils(fils: number): string {
  const sign = fils < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(fils));
  const whole = Math.trunc(abs / FILS_PER_KWD);
  const frac = (abs % FILS_PER_KWD).toString().padStart(3, '0');
  return `${sign}${whole}.${frac}`;
}

/** Localized currency string, e.g. 9000 → "KWD 9.000" / "د.ك ٩٫٠٠٠". */
export function formatKwd(fils: number, locale: 'en' | 'ar' = 'en'): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-KW' : 'en-KW', {
    style: 'currency',
    currency: CURRENCY,
  }).format(fils / FILS_PER_KWD);
}

/** Convert a decimal KWD value to integer fils (rounded). */
export function kwdToFils(kwd: number): number {
  return Math.round(kwd * FILS_PER_KWD);
}
