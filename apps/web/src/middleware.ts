import { routing } from '@core/i18n';
import createMiddleware from 'next-intl/middleware';

// Locale routing (redirect `/` → `/<locale>`, negotiate, etc.).
// Auth is not enforced here: the (app) layout, server actions and auth hooks do that.
export default createMiddleware(routing);

export const config = {
  // Everything except API routes, Next internals, and files with an extension.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
