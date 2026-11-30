import { getActiveOrganizationId, hasPermission, twoFactorBlocked } from '@core/auth';
import { PLAN_TIERS, PLANS, formatKwd, getPaymentProvider } from '@core/billing';
import { seatsUsed } from '@core/db';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CancelSubscriptionForm } from '@/components/cancel-subscription-form';
import { RefreshRoute } from '@/components/refresh-route';
import { UpgradeForm } from '@/components/upgrade-form';
import { getOrgPlan } from '@/lib/billing';

export default async function BillingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('billing');
  const h = await headers();
  if (await twoFactorBlocked(h)) return <RefreshRoute />;
  const orgId = await getActiveOrganizationId(h);
  const canManage = await hasPermission(h, { settings: ['manage'] });
  if (!orgId || !canManage) {
    const tf = await getTranslations('settings');
    return <p className="text-muted-foreground text-sm">{tf('forbidden')}</p>;
  }

  const { tier, plan, status, entitled } = await getOrgPlan(orgId, null);
  const used = await seatsUsed(orgId);
  const lang = locale === 'ar' ? 'ar' : 'en';
  const cap = plan.memberCap === null ? t('unlimited') : String(plan.memberCap);
  const billingLive = getPaymentProvider().name !== 'stub';
  const checkout = (await searchParams).checkout;
  const canCancel = billingLive && plan.priceFils > 0 && status === 'active';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">{t('subtitle')}</p>
      </div>

      {checkout === 'success' && (
        <p className="rounded-md border border-green-600/40 bg-green-600/10 px-3 py-2 text-sm">
          {t('checkoutSuccess')}
        </p>
      )}
      {checkout === 'cancel' && (
        <p className="text-muted-foreground rounded-md border px-3 py-2 text-sm">
          {t('checkoutCanceled')}
        </p>
      )}

      <section className="rounded-lg border p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground text-sm">{t('currentPlan')}</p>
            <p className="text-lg font-semibold">{t(`tiers.${tier}.name`)}</p>
          </div>
          <span className="text-muted-foreground rounded-full border px-2 py-0.5 text-xs">
            {t(`status.${status}`)}
          </span>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">{t('price')}</dt>
            <dd>
              {plan.priceFils === 0
                ? t('free')
                : `${formatKwd(plan.priceFils, lang)} / ${t('month')}`}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('seats')}</dt>
            <dd>{t('seatsUsed', { used, cap })}</dd>
          </div>
        </dl>
        {canCancel && <CancelSubscriptionForm label={t('cancelPlan')} done={t('cancelDone')} />}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{t('availablePlans')}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PLAN_TIERS.map((tk) => {
            const p = PLANS[tk];
            // Entitled, not nominal: a canceled or expired plan can be bought again.
            const isCurrent = tk === entitled;
            return (
              <div
                key={tk}
                className={`rounded-lg border p-4 ${isCurrent ? 'border-foreground' : ''}`}
              >
                <p className="font-semibold">{t(`tiers.${tk}.name`)}</p>
                <p className="mt-1 text-lg font-semibold">
                  {p.priceFils === 0 ? t('free') : formatKwd(p.priceFils, lang)}
                  {p.priceFils !== 0 && (
                    <span className="text-muted-foreground text-xs"> / {t('month')}</span>
                  )}
                </p>
                <p className="text-muted-foreground mt-2 text-xs">
                  {p.memberCap === null ? t('unlimitedMembers') : t('upToMembers', { n: p.memberCap })}
                </p>
                {isCurrent ? (
                  <p className="mt-3 text-xs font-medium">{t('yourPlan')}</p>
                ) : billingLive && p.priceFils > 0 ? (
                  <UpgradeForm tier={tk} locale={locale} label={t('choosePlan')} />
                ) : !billingLive ? (
                  <button
                    type="button"
                    disabled
                    title={t('comingSoon')}
                    className="text-muted-foreground mt-3 w-full cursor-not-allowed rounded-md border px-3 py-1.5 text-xs"
                  >
                    {t('comingSoon')}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="text-muted-foreground text-xs">
          {billingLive ? t('poweredBy') : t('checkoutNote')}
        </p>
      </section>
    </div>
  );
}
