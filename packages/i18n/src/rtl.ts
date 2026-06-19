import type { Locale } from './routing';

const RTL_LOCALES: readonly Locale[] = ['ar'];

export function isRtl(locale: string): boolean {
  return RTL_LOCALES.includes(locale as Locale);
}

/** Text direction for `<html dir>`. Drives all RTL behavior via CSS logical properties. */
export function getDirection(locale: string): 'rtl' | 'ltr' {
  return isRtl(locale) ? 'rtl' : 'ltr';
}
