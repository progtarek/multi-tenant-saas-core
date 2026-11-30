import { createHmac, timingSafeEqual } from 'node:crypto';
import { FILS_PER_KWD } from './money';
import { PLAN_TIERS, planForTier, type PlanTier } from './plans';
import type { CreateCheckoutInput, PaymentProvider, WebhookEvent } from './provider';

/**
 * MyFatoorah (KNET + cards, KWD) behind the `PaymentProvider` seam. Configured
 * entirely from env; when any var is missing the factory returns the stub instead,
 * so the app ships inert until real credentials land. All money crosses the boundary
 * as integer fils and is converted to a KWD decimal only at the MyFatoorah edge.
 */
export interface MyFatoorahConfig {
  apiKey: string;
  /** API base, e.g. https://apitest.myfatoorah.com (sandbox) or https://api.myfatoorah.com. */
  baseUrl: string;
  webhookSecret: string;
}

/** Resolve config from env, or null when unconfigured (→ stub stays active). */
export function myFatoorahConfigFromEnv(): MyFatoorahConfig | null {
  const apiKey = process.env.MYFATOORAH_API_KEY;
  const baseUrl = process.env.MYFATOORAH_BASE_URL;
  const webhookSecret = process.env.MYFATOORAH_WEBHOOK_SECRET;
  if (!apiKey || !baseUrl || !webhookSecret) return null;
  return { apiKey, baseUrl: baseUrl.replace(/\/+$/, ''), webhookSecret };
}

/** Map a MyFatoorah transaction status to a normalized webhook event type. */
export function mapTransactionStatus(status: string): WebhookEvent['type'] | null {
  switch (status.toUpperCase()) {
    case 'SUCCESS':
    case 'SUCCSS': // MyFatoorah has historically shipped this misspelling
    case 'PAID':
      return 'subscription.active';
    case 'CANCELED':
    case 'CANCELLED':
      return 'subscription.canceled';
    case 'FAILED':
    case 'EXPIRED':
    case 'ERROR':
      return 'payment.failed';
    default:
      return null;
  }
}

/**
 * The string MyFatoorah signs (Webhook V1): not the raw body, but the `Data` fields
 * sorted alphabetically and joined as `key=value,key2=value2`, with null → ''.
 * https://docs.myfatoorah.com/docs/webhook-signature
 * Covers V1 payloads only: V2 nests Data and signs five fixed keys, so it needs its
 * own branch here before the portal webhook is switched to V2.
 */
export function signatureBase(data: Record<string, unknown>): string {
  return Object.keys(data)
    .sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1))
    .map((key) => `${key}=${asString(data[key]) ?? ''}`)
    .join(',');
}

/**
 * Verify a MyFatoorah webhook: base64(HMAC-SHA256(secret, signed)) compared in
 * constant time against the `MyFatoorah-Signature` header. `signed` is
 * `signatureBase(Data)`.
 */
export function verifyWebhookSignature(
  signed: string,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature) return false;
  const expected = createHmac('sha256', secret).update(signed, 'utf8').digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface ParsedWebhook {
  invoiceId: string;
  status: string;
  organizationId?: string;
  tier?: PlanTier;
}

function asString(v: unknown): string | undefined {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return undefined;
}

/** The object holding the webhook fields: `Data`, or the root for a flat payload. */
export function webhookData(rawBody: string): Record<string, unknown> | null {
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  return (root.Data && typeof root.Data === 'object' ? root.Data : root) as Record<string, unknown>;
}

/** Parse an already-signature-verified webhook body into the fields we trust. */
export function parseWebhookBody(rawBody: string): ParsedWebhook | null {
  const data = webhookData(rawBody);
  if (!data) return null;
  const invoiceId = asString(data.InvoiceId) ?? asString(data.PaymentId);
  const status = asString(data.TransactionStatus) ?? asString(data.InvoiceStatus);
  if (!invoiceId || !status) return null;
  const organizationId = asString(data.CustomerReference);
  const tierRaw = asString(data.UserDefinedField);
  const tier = tierRaw && (PLAN_TIERS as string[]).includes(tierRaw) ? (tierRaw as PlanTier) : undefined;
  return { invoiceId, status, organizationId, tier };
}

interface SendPaymentResponse {
  IsSuccess?: boolean;
  Message?: string;
  Data?: { InvoiceURL?: string; InvoiceId?: number };
}

export class MyFatoorahProvider implements PaymentProvider {
  readonly name = 'myfatoorah';

  constructor(private readonly config: MyFatoorahConfig) {}

  async createCheckout(input: CreateCheckoutInput): Promise<{ url: string } | { error: string }> {
    const plan = planForTier(input.tier);
    if (plan.priceFils <= 0) return { error: 'This plan does not require payment' };
    try {
      const res = await fetch(`${this.config.baseUrl}/v2/SendPayment`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          NotificationOption: 'LNK',
          InvoiceValue: plan.priceFils / FILS_PER_KWD, // fils → KWD decimal
          DisplayCurrencyIso: 'KWD',
          CustomerReference: input.organizationId,
          UserDefinedField: input.tier,
          CallBackUrl: input.successUrl,
          ErrorUrl: input.cancelUrl,
        }),
      });
      let json: SendPaymentResponse;
      try {
        json = (await res.json()) as SendPaymentResponse;
      } catch {
        // Non-JSON body (bad credentials, gateway 5xx/HTML error page, etc.).
        return { error: `Payment gateway is unavailable (${res.status}). Please try again later.` };
      }
      if (!res.ok || !json.IsSuccess || !json.Data?.InvoiceURL) {
        return { error: json.Message || `Could not start checkout (${res.status})` };
      }
      return { url: json.Data.InvoiceURL };
    } catch {
      return { error: 'Could not reach the payment gateway. Please try again.' };
    }
  }

  async cancelSubscription(_providerSubscriptionId: string): Promise<{ ok: boolean; error?: string }> {
    // MyFatoorah invoices are one-off (no recurring token in the base API); the
    // subscription is canceled locally by the caller — nothing to cancel upstream.
    return { ok: true };
  }

  async handleWebhook(req: {
    headers: Record<string, string>;
    body: string;
  }): Promise<WebhookEvent | null> {
    const signature = req.headers['myfatoorah-signature'] ?? req.headers['x-myfatoorah-signature'];
    const data = webhookData(req.body);
    if (!data || !verifyWebhookSignature(signatureBase(data), signature, this.config.webhookSecret)) {
      return null;
    }
    const parsed = parseWebhookBody(req.body);
    if (!parsed) return null;
    const type = mapTransactionStatus(parsed.status);
    if (!type) return null;
    return {
      type,
      organizationId: parsed.organizationId,
      providerSubscriptionId: parsed.invoiceId,
      tier: parsed.tier,
    };
  }
}
