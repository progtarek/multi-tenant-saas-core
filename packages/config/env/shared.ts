import { z } from 'zod';

/**
 * Shared environment fragments, composed by each app's own `env.ts`
 * via `@t3-oss/env-nextjs`. Kept as plain zod schemas (framework-agnostic)
 * so they can be reused server-side and in tooling.
 *
 * Phase 2+ will extend these with DATABASE_URL, BETTER_AUTH_SECRET, etc.
 */
export const sharedServerEnv = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // MyFatoorah billing (Phase 11) — all-or-nothing; when unset the payment provider
  // resolves to the inert stub. Read directly by `@sword/billing` at runtime.
  MYFATOORAH_API_KEY: z.string().optional(),
  MYFATOORAH_BASE_URL: z.string().url().optional(),
  MYFATOORAH_WEBHOOK_SECRET: z.string().optional(),
};

export const sharedClientEnv = {
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3000'),
};

export const sharedRuntimeEnv = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  MYFATOORAH_API_KEY: process.env.MYFATOORAH_API_KEY,
  MYFATOORAH_BASE_URL: process.env.MYFATOORAH_BASE_URL,
  MYFATOORAH_WEBHOOK_SECRET: process.env.MYFATOORAH_WEBHOOK_SECRET,
};
