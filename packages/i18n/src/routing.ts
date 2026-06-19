import { defineRouting } from 'next-intl/routing';

/** Locale routing. Arabic + English at launch; every URL is locale-prefixed. */
export const routing = defineRouting({
  locales: ['en', 'ar'],
  defaultLocale: 'en',
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];
