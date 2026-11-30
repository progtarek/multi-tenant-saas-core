import { formatKwd, getPaymentProvider, planForTier } from '@core/billing';
import { tenant } from '@core/db';
import { sendReceiptEmail } from '@core/email';
import { NextResponse } from 'next/server';

// node runtime: the provider uses node:crypto for signature verification and the
// DAL uses the pg driver. No Better Auth CSRF here — the HMAC signature is the trust
// anchor for this provider-to-server callback.
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.text();
  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headers[key] = value; // Request header names are already lowercased
  });

  const provider = getPaymentProvider();
  const event = await provider.handleWebhook({ headers, body });
  if (!event) return NextResponse.json({ ok: false }, { status: 400 });
  if (!event.organizationId) return NextResponse.json({ ok: true, ignored: true });

  const dal = tenant({ organizationId: event.organizationId, userId: null });
  const invoiceId = event.providerSubscriptionId ?? 'unknown';

  if (event.type === 'subscription.active') {
    // Paid but no recognizable tier: nothing safe to apply, and it must not fall
    // through to the failure branch below (that would mark a paying org past_due).
    if (!event.tier) return NextResponse.json({ ok: true, ignored: true });
    const tier = event.tier;
    const result = await dal.applyBillingEvent({
      eventId: `${invoiceId}:active`,
      type: event.type,
      status: 'active',
      tier,
      provider: provider.name,
      providerSubscriptionId: event.providerSubscriptionId ?? null,
      // Plans are monthly and invoices one-off: each payment buys 30 days.
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    if (result.applied) {
      try {
        const contact = await dal.getBillingContact();
        if (contact?.ownerEmail) {
          await sendReceiptEmail({
            to: contact.ownerEmail,
            orgName: contact.orgName ?? 'your organization',
            planName: tier.charAt(0).toUpperCase() + tier.slice(1),
            amount: formatKwd(planForTier(tier).priceFils, 'en'),
            invoiceId,
          });
        }
      } catch {
        // Receipts are best-effort — never fail the webhook, or the provider retries it.
      }
    }
    return NextResponse.json({ ok: true, applied: result.applied });
  }

  // Failure / cancellation: update status only, keep the recorded tier.
  const status = event.type === 'subscription.canceled' ? 'canceled' : 'past_due';
  const result = await dal.applyBillingEvent({
    eventId: `${invoiceId}:${status}`,
    type: event.type,
    status,
    provider: provider.name,
    providerSubscriptionId: event.providerSubscriptionId ?? null,
  });
  return NextResponse.json({ ok: true, applied: result.applied });
}
