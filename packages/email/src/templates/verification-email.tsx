import { Body, Container, Head, Heading, Html, Link, Preview, Text } from '@react-email/components';

type Locale = 'en' | 'ar';

const STRINGS = {
  en: {
    preview: 'Verify your email address',
    heading: 'Verify your email',
    body: 'Confirm your email address to finish setting up your SaaS Core account.',
    cta: 'Verify email',
    ignore: "If you didn't create an account, you can safely ignore this email.",
  },
  ar: {
    preview: 'تأكيد بريدك الإلكتروني',
    heading: 'تأكيد بريدك الإلكتروني',
    body: 'أكِّد عنوان بريدك الإلكتروني لإكمال إعداد حسابك في SaaS Core.',
    cta: 'تأكيد البريد الإلكتروني',
    ignore: 'إذا لم تُنشئ حسابًا، يمكنك تجاهل هذه الرسالة بأمان.',
  },
} as const;

export const verificationSubject: Record<Locale, string> = {
  en: 'Verify your email',
  ar: 'تأكيد بريدك الإلكتروني',
};

export function VerificationEmail({ url, locale = 'en' }: { url: string; locale?: Locale }) {
  const t = STRINGS[locale] ?? STRINGS.en;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const textAlign = dir === 'rtl' ? 'right' : 'left';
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
          <Text style={{ fontSize: '14px', color: '#3f3f46', margin: '0 0 24px' }}>{t.body}</Text>
          <Link
            href={url}
            style={{
              display: 'inline-block',
              backgroundColor: '#111111',
              color: '#ffffff',
              padding: '10px 20px',
              borderRadius: '6px',
              textDecoration: 'none',
              fontSize: '14px',
            }}
          >
            {t.cta}
          </Link>
          <Text style={{ fontSize: '12px', color: '#a1a1aa', margin: '24px 0 0' }}>{t.ignore}</Text>
        </Container>
      </Body>
    </Html>
  );
}
