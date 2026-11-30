import type { NextConfig } from 'next';
import { config as loadEnv } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const monorepoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
loadEnv({ path: join(monorepoRoot, '.env') });

// The admin app connects as the OWNER role (cross-tenant, bypasses RLS) and uses its
// own auth URL. Locally we override the shared values; on Vercel they're set directly.
if (process.env.ADMIN_DATABASE_URL) process.env.DATABASE_URL = process.env.ADMIN_DATABASE_URL;
if (process.env.ADMIN_BETTER_AUTH_URL) process.env.BETTER_AUTH_URL = process.env.ADMIN_BETTER_AUTH_URL;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root: monorepoRoot },
  transpilePackages: ['@core/ui', '@core/config', '@core/auth', '@core/billing', '@core/db', '@core/email'],
};

export default nextConfig;
