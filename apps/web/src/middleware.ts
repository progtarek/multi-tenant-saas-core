import { routing } from '@sword/i18n';
import createMiddleware from 'next-intl/middleware';

// Locale routing (redirect `/` → `/<locale>`, negotiate, etc.).
// Auth/permission guards will compose here in Phase 5.
export default createMiddleware(routing);

export const config = {
  // Everything except API routes, Next internals, and files with an extension.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
