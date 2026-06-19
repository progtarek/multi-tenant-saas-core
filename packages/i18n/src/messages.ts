import type { Locale } from './routing';
import ar from '../messages/ar.json';
import en from '../messages/en.json';

/** Statically-bundled catalogs (small, two locales) — keyed by locale. */
export const messages = { en, ar } as const;

export function getMessages(locale: Locale) {
  return messages[locale];
}

/** The catalog shape, for typed translation keys. */
export type Messages = typeof en;
