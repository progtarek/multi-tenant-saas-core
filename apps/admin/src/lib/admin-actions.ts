'use server';

import { auth } from '@sword/auth';
import { adminDb } from '@sword/db';
import { headers } from 'next/headers';

type Result = { ok?: boolean; error?: string };

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== 'admin') return null;
  return session;
}

export async function setSuspendedAction(organizationId: string, suspended: boolean): Promise<Result> {
  const session = await requireAdmin();
  if (!session) return { error: 'Forbidden' };
  try {
    await adminDb.setOrgSuspended(organizationId, suspended);
    await adminDb.recordAdminAudit({
      actorUserId: session.user.id,
      action: suspended ? 'org.suspended' : 'org.reactivated',
      targetType: 'organization',
      targetId: organizationId,
    });
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Failed' };
  }
}
