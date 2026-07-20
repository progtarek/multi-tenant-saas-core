/**
 * Theme (light/dark/system) helpers shared by all apps. The dark palette lives in
 * theme.css under `.dark`; this module just toggles that class + persists the choice.
 */
export const THEME_COOKIE = 'saas-core-theme';

export type Theme = 'light' | 'dark' | 'system';

/**
 * Synchronous inline script for the document <head>. Runs before first paint, reads
 * the theme cookie, and toggles `.dark` on <html> — including resolving `system` via
 * prefers-color-scheme — so there is no flash of the wrong theme.
 */
export const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);var p=m?decodeURIComponent(m[1]):'system';var d=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

/** Resolve a preference to the effective "is dark" boolean (client-side). */
export function resolveDark(pref: Theme): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Persist the preference (1-year cookie) and apply the class immediately. */
export function applyTheme(pref: Theme): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${THEME_COOKIE}=${pref}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.classList.toggle('dark', resolveDark(pref));
}
