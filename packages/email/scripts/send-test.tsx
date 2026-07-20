import { render } from '@react-email/render';
import { sendVerificationEmail } from '../src/send';
import { VerificationEmail } from '../src/templates/verification-email';

// Render checks (no network) + optional live send to TEST_EMAIL_TO.
const enHtml = await render(<VerificationEmail url="https://saas-core.app/en/verify?token=demo" locale="en" />);
const arHtml = await render(<VerificationEmail url="https://saas-core.app/ar/verify?token=demo" locale="ar" />);
console.log('en dir=ltr :', enHtml.includes('dir="ltr"'));
console.log('ar dir=rtl :', arHtml.includes('dir="rtl"'));
console.log('ar Arabic  :', arHtml.includes('تأكيد'));

const to = process.env.TEST_EMAIL_TO;
if (to) {
  const en = await sendVerificationEmail({ to, url: 'https://saas-core.app/en/verify?token=demo', locale: 'en' });
  console.log('live send (en) →', en);
  const ar = await sendVerificationEmail({ to, url: 'https://saas-core.app/ar/verify?token=demo', locale: 'ar' });
  console.log('live send (ar) →', ar);
} else {
  console.log('TEST_EMAIL_TO not set — skipped live send');
}
