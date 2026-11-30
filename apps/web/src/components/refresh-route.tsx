'use client';

import { useRouter } from '@core/i18n';
import { useEffect } from 'react';

/**
 * Renders the whole route again on the server, layouts included. A page returns this when
 * the app layout would now show another screen (2FA enrolment): client-side navigation
 * renders only the page, so the layout in an already-open tab is stale.
 */
export function RefreshRoute() {
  const router = useRouter();
  useEffect(() => router.refresh(), [router]);
  return null;
}
