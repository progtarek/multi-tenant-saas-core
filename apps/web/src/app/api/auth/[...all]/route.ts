import { auth } from '@sword/auth';
import { toNextJsHandler } from 'better-auth/next-js';

// Better Auth catch-all handler (sign-in/up, session, org, 2FA, admin endpoints).
export const { GET, POST } = toNextJsHandler(auth.handler);
