import { Body, Container, Head, Heading, Html, Link, Preview, Text } from '@react-email/components';

type Locale = 'en' | 'ar';

const STRINGS = {
  en: {
    preview: 'You have been invited to a team',
    heading: 'Join {org}',
    body: '{inviter} invited you to join {org} on SaaS Core.',
    cta: 'Accept invitation',
    ignore: "If you weren't expecting this invitation, you can ignore this email.",
  },
  ar: {
    preview: 'لقد تمت دعوتك إلى فريق',
    heading: 'انضم إلى {org}',
    body: 'دعاك {inviter} للانضمام إلى {org} على SaaS Core.',
    cta: 'قبول الدعوة',
    ignore: 'إذا لم تكن تتوقع هذه الدعوة، يمكنك تجاهل هذه الرسالة.',
  },
} as const;

export const invitationSubject: Record<Locale, string> = {
  en: "You're invited to join a team on SaaS Core",
  ar: 'تمت دعوتك للانضمام إلى فريق على SaaS Core',
};

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

export function InvitationEmail({
  url,
  orgName,
  inviter,
  locale = 'en',
}: {
  url: string;
  orgName: string;
  inviter: string;
  locale?: Locale;
}) {
  const t = STRINGS[locale] ?? STRINGS.en;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const textAlign = dir === 'rtl' ? 'right' : 'left';
  const vars = { org: orgName, inviter };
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
          <Heading style={{ fontSize: '20px', margin: '0 0 12px' }}>{fill(t.heading, vars)}</Heading>
          <Text style={{ fontSize: '14px', color: '#3f3f46', margin: '0 0 24px' }}>
            {fill(t.body, vars)}
          </Text>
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
