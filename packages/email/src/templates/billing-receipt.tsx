import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

type Locale = 'en' | 'ar';

const STRINGS = {
  en: {
    preview: 'Your SaaS Core payment receipt',
    heading: 'Payment received',
    body: 'Thank you — your payment for {org} has been received.',
    plan: 'Plan',
    amount: 'Amount',
    invoice: 'Invoice',
    footer: 'This is your receipt. No action is needed.',
  },
  ar: {
    preview: 'إيصال الدفع الخاص بك من SaaS Core',
    heading: 'تم استلام الدفعة',
    body: 'شكرًا لك — تم استلام دفعتك الخاصة بـ {org}.',
    plan: 'الخطة',
    amount: 'المبلغ',
    invoice: 'الفاتورة',
    footer: 'هذا إيصالك. لا حاجة لاتخاذ أي إجراء.',
  },
} as const;

export const receiptSubject: Record<Locale, string> = {
  en: 'Your SaaS Core payment receipt',
  ar: 'إيصال الدفع من SaaS Core',
};

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

export function BillingReceipt({
  orgName,
  planName,
  amount,
  invoiceId,
  locale = 'en',
}: {
  orgName: string;
  planName: string;
  amount: string;
  invoiceId: string;
  locale?: Locale;
}) {
  const t = STRINGS[locale] ?? STRINGS.en;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const textAlign = dir === 'rtl' ? 'right' : 'left';
  const row = { fontSize: '14px', color: '#3f3f46', margin: '0 0 6px' };
  return (
    <Html lang={locale} dir={dir}>
      <Head />
      <Preview>{t.preview}</Preview>
      <Body
        style={{
          backgroundColor: '#f4f4f5',
          fontFamily: 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif',
          margin: 0,
          padding: '24px',
        }}
      >
        <Container
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            padding: '32px',
            maxWidth: '480px',
            textAlign,
          }}
        >
          <Heading style={{ fontSize: '20px', margin: '0 0 12px' }}>{t.heading}</Heading>
          <Text style={{ fontSize: '14px', color: '#3f3f46', margin: '0 0 20px' }}>
            {fill(t.body, { org: orgName })}
          </Text>
          <Section
            style={{
              borderTop: '1px solid #e4e4e7',
              borderBottom: '1px solid #e4e4e7',
              padding: '16px 0',
              margin: '0 0 20px',
            }}
          >
            <Text style={row}>
              {t.plan}: <strong>{planName}</strong>
            </Text>
            <Text style={row}>
              {t.amount}: <strong>{amount}</strong>
            </Text>
            <Text style={{ ...row, margin: 0 }}>
              {t.invoice}: <strong>{invoiceId}</strong>
            </Text>
          </Section>
          <Text style={{ fontSize: '12px', color: '#a1a1aa', margin: 0 }}>{t.footer}</Text>
        </Container>
      </Body>
    </Html>
  );
}
