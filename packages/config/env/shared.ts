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
};

export const sharedClientEnv = {
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3000'),
};

export const sharedRuntimeEnv = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
};
