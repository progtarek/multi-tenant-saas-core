import { render } from '@react-email/render';
import { emailSender } from './sender';
import { BillingReceipt, receiptSubject } from './templates/billing-receipt';
import { InvitationEmail, invitationSubject } from './templates/invitation-email';
import { VerificationEmail, verificationSubject } from './templates/verification-email';

export type EmailLocale = 'en' | 'ar';

export async function sendVerificationEmail(opts: { to: string; url: string; locale?: EmailLocale }) {
  const locale = opts.locale ?? 'en';
  const html = await render(<VerificationEmail url={opts.url} locale={locale} />);
  return emailSender.send({ to: opts.to, subject: verificationSubject[locale], html });
}

export async function sendInvitationEmail(opts: {
  to: string;
  url: string;
  orgName: string;
  inviter: string;
  locale?: EmailLocale;
}) {
  const locale = opts.locale ?? 'en';
  const html = await render(
    <InvitationEmail url={opts.url} orgName={opts.orgName} inviter={opts.inviter} locale={locale} />,
  );
  return emailSender.send({ to: opts.to, subject: invitationSubject[locale], html });
}

export async function sendReceiptEmail(opts: {
  to: string;
  orgName: string;
  planName: string;
  amount: string;
  invoiceId: string;
  locale?: EmailLocale;
}) {
  const locale = opts.locale ?? 'en';
  const html = await render(
    <BillingReceipt
      orgName={opts.orgName}
      planName={opts.planName}
      amount={opts.amount}
      invoiceId={opts.invoiceId}
      locale={locale}
    />,
  );
  return emailSender.send({ to: opts.to, subject: receiptSubject[locale], html });
}
