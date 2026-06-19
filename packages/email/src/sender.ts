import { Resend } from 'resend';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<{ id: string | null; error?: string }>;
}

let client: Resend | null = null;
function resend(): Resend {
  if (!client) {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      throw new Error('RESEND_API_KEY is not set');
    }
    client = new Resend(key);
  }
  return client;
}

/**
 * Default sender = Resend. To switch providers (SES/Postmark/SMTP), replace this
 * module's implementation — templates and call sites stay unchanged.
 * Constructed lazily so importing this package never requires the key at build time.
 */
export const emailSender: EmailSender = {
  async send({ to, subject, html, from }) {
    const sender = from ?? process.env.EMAIL_FROM ?? 'onboarding@resend.dev';
    const { data, error } = await resend().emails.send({ from: sender, to, subject, html });
    if (error) {
      return { id: null, error: error.message };
    }
    return { id: data?.id ?? null };
  },
};
