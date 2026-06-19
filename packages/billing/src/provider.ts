import { MyFatoorahProvider, myFatoorahConfigFromEnv } from './myfatoorah';
import type { PlanTier } from './plans';

export interface CreateCheckoutInput {
  organizationId: string;
  tier: PlanTier;
  successUrl: string;
  cancelUrl: string;
}

export interface WebhookEvent {
  type: 'subscription.active' | 'subscription.canceled' | 'payment.failed';
  organizationId?: string;
  providerSubscriptionId?: string;
  tier?: PlanTier;
}

/**
 * The one-module payment seam. MyFatoorah (KNET + cards, KWD) implements this in
 * Phase 11; swapping providers is a single-module change. Everything upstream
 * (UI, subscription model, tier limits) is provider-agnostic.
 */
export interface PaymentProvider {
  readonly name: string;
  /** Start a checkout/subscription for an org's tier; returns a redirect URL. */
  createCheckout(input: CreateCheckoutInput): Promise<{ url: string } | { error: string }>;
  /** Cancel a subscription at the provider. */
  cancelSubscription(providerSubscriptionId: string): Promise<{ ok: boolean; error?: string }>;
  /** Verify + normalize a provider webhook (returns null if invalid/unhandled). */
  handleWebhook(req: { headers: Record<string, string>; body: string }): Promise<WebhookEvent | null>;
}

/** No-op provider until a real gateway lands (Phase 11). */
export const stubPaymentProvider: PaymentProvider = {
  name: 'stub',
  async createCheckout() {
    return { error: 'Billing is not enabled yet' };
  },
  async cancelSubscription() {
    return { ok: false, error: 'Billing is not enabled yet' };
  },
  async handleWebhook() {
    return null;
  },
};

/**
 * Resolve the active provider: MyFatoorah when fully configured via env, else the
 * inert stub. A single switch — nothing upstream knows which provider is live.
 */
export function getPaymentProvider(): PaymentProvider {
  const config = myFatoorahConfigFromEnv();
  return config ? new MyFatoorahProvider(config) : stubPaymentProvider;
}
