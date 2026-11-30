'use server';

import { getActiveOrganizationId, hasPermission, twoFactorBlocked } from '@core/auth';
import { getPaymentProvider, type PlanTier } from '@core/billing';
import { tenant } from '@core/db';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export interface CheckoutState {
  error?: string;
}

/**
 * Start a checkout for a tier. Resolves org + permission server-side (never trusts
 * client input), then hands off to the active PaymentProvider. With the stub provider
 * this returns its "not enabled" error; with MyFatoorah it redirects to the gateway.
 */
export async function startCheckoutAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const tier = String(formData.get('tier') ?? '') as PlanTier;
  const locale = String(formData.get('locale') ?? 'en');
  const h = await headers();
  const orgId = await getActiveOrganizationId(h);
  if (!orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  if (!(await hasPermission(h, { settings: ['manage'] }))) return { error: 'Forbidden' };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const result = await getPaymentProvider().createCheckout({
    organizationId: orgId,
    tier,
    successUrl: `${appUrl}/${locale}/settings/billing?checkout=success`,
    cancelUrl: `${appUrl}/${locale}/settings/billing?checkout=cancel`,
  });
  if ('url' in result) redirect(result.url); // throws NEXT_REDIRECT — must stay out of try/catch
  return { error: result.error };
}

export interface CancelState {
  error?: string;
  ok?: boolean;
}

/** Cancel the org's subscription (provider + local state → back to free entitlements). */
export async function cancelSubscriptionAction(
  _prev: CancelState,
  _formData: FormData,
): Promise<CancelState> {
  const h = await headers();
  const orgId = await getActiveOrganizationId(h);
  if (!orgId) return { error: 'No active organization' };
  if (await twoFactorBlocked(h)) return { error: 'Two-factor authentication is required' };
  if (!(await hasPermission(h, { settings: ['manage'] }))) return { error: 'Forbidden' };

  const dal = tenant({ organizationId: orgId, userId: null });
  const sub = await dal.getSubscription();
  if (!sub || sub.status !== 'active') return { error: 'No active subscription' };

  const provider = getPaymentProvider();
  if (sub.providerSubscriptionId) {
    const res = await provider.cancelSubscription(sub.providerSubscriptionId);
    if (!res.ok) return { error: res.error ?? 'Cancellation failed' };
  }
  await dal.setSubscriptionTier({
    tier: sub.tier,
    status: 'canceled',
    provider: sub.provider,
    providerSubscriptionId: sub.providerSubscriptionId,
  });
  return { ok: true };
}
