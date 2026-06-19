'use server';

import { auth } from '@sword/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

type Result = { error?: string };

/**
 * Accept an invitation, make the joined org active, then redirect to the dashboard.
 * Better Auth enforces that the session user's email matches the invitation. The
 * redirect happens server-side (outside the try) so navigation is reliable — a
 * client-side push after a server action can race the action's own re-render.
 */
export async function acceptInvitationAction(
  invitationId: string,
  organizationId: string,
  locale: string,
): Promise<Result> {
  const h = await headers();
  try {
    await auth.api.acceptInvitation({ headers: h, body: { invitationId } });
    await auth.api.setActiveOrganization({ headers: h, body: { organizationId } });
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not accept the invitation' };
  }
  redirect(`/${locale}/dashboard`); // throws NEXT_REDIRECT — must stay out of the try/catch
}

export async function rejectInvitationAction(
  invitationId: string,
  locale: string,
): Promise<Result> {
  const h = await headers();
  try {
    await auth.api.rejectInvitation({ headers: h, body: { invitationId } });
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not decline the invitation' };
  }
  redirect(`/${locale}/dashboard`);
}
