'use server';

import { auth } from '@sword/auth';
import { headers } from 'next/headers';

type Result = { ok?: boolean; error?: string };

/**
 * Accept an invitation, then make the joined org active so the invitee lands in it.
 * Better Auth enforces that the session user's email matches the invitation.
 */
export async function acceptInvitationAction(
  invitationId: string,
  organizationId: string,
): Promise<Result> {
  const h = await headers();
  try {
    await auth.api.acceptInvitation({ headers: h, body: { invitationId } });
    await auth.api.setActiveOrganization({ headers: h, body: { organizationId } });
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not accept the invitation' };
  }
}

export async function rejectInvitationAction(invitationId: string): Promise<Result> {
  const h = await headers();
  try {
    await auth.api.rejectInvitation({ headers: h, body: { invitationId } });
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not decline the invitation' };
  }
}
