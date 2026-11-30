import { tenant } from '@core/db';
import { auth } from './auth';
import { twoFactorPending } from './policy';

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

/**
 * True when the caller must enrol in TOTP before acting: the active org's effective 2FA
 * policy is `required` and they have not. Server actions and pages call this themselves:
 * the app layout that shows the enrolment screen guards neither actions nor a page
 * reached by client-side navigation.
 */
export async function twoFactorBlocked(headers: Headers): Promise<boolean> {
  const session = await auth.api.getSession({ headers });
  if (!session) return true;
  if (session.user.twoFactorEnabled) return false;
  const orgId = session.session.activeOrganizationId;
  const settings = orgId
    ? await tenant({ organizationId: orgId, userId: session.user.id }).getSettings()
    : null;
  return twoFactorPending(session.user, settings?.twoFactorEnforcement);
}

export type BlogAction = 'create' | 'update' | 'delete' | 'publish';

/**
 * Admin-plugin `blog` permission check for the caller's session (platform admins).
 * Gates the admin blog routes + authoring actions.
 */
export async function hasBlogPermission(headers: Headers, action: BlogAction): Promise<boolean> {
  try {
    const res = await auth.api.userHasPermission({
      headers,
      body: { permissions: { blog: [action] } },
    });
    return Boolean((res as { success?: boolean } | null)?.success);
  } catch {
    return false;
  }
}
