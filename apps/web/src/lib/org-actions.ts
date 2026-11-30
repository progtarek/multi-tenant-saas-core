'use server';

import { auth, onboardingMode, twoFactorBlocked } from '@core/auth';
import { requestOrganization, tenant } from '@core/db';
import { headers } from 'next/headers';

export async function createOrganizationAction(
  name: string,
): Promise<{ ok?: boolean; pending?: boolean; error?: string }> {
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: 'Name is required' };
  }

  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session) {
    return { error: 'Unauthorized' };
  }
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };

  // Pluggable onboarding: in approval mode we queue a request instead of creating.
  if (onboardingMode() === 'invite-only-approval') {
    await requestOrganization(session.user.id, trimmed);
    return { pending: true };
  }

  const slug = `${trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Date.now().toString(36).slice(-4)}`;

  const org = await auth.api.createOrganization({ headers: h, body: { name: trimmed, slug } });
  if (!org) {
    return { error: 'Could not create organization' };
  }
  await auth.api.setActiveOrganization({ headers: h, body: { organizationId: org.id } });

  // Audit through the DAL (org-scoped, append-only).
  await tenant({ organizationId: org.id, userId: session.user.id }).recordAudit({
    action: 'organization.created',
    resourceType: 'organization',
    resourceId: org.id,
    metadata: { name: trimmed },
  });

  return { ok: true };
}
