import { auth } from './auth';

/**
 * Active organization id — resolved SERVER-SIDE from the session.
 * Never trust an organization id supplied by the client (IDOR defense).
 */
export async function getActiveOrganizationId(headers: Headers): Promise<string | null> {
  const session = await auth.api.getSession({ headers });
  return session?.session.activeOrganizationId ?? null;
}

/**
 * Check a permission against the caller's ACTIVE organization.
 * `permissions` is a resource → actions map, e.g. `{ audit: ['read'] }`.
 */
export async function hasPermission(
  headers: Headers,
  permissions: Record<string, string[]>,
): Promise<boolean> {
  try {
    const res = await auth.api.hasPermission({ headers, body: { permissions } });
    return Boolean((res as { success?: boolean } | null)?.success);
  } catch {
    return false;
  }
}
