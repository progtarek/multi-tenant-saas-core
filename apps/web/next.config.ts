import type { NextConfig } from 'next';
import { config as loadEnv } from 'dotenv';
import createNextIntlPlugin from 'next-intl/plugin';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pin the workspace root so Next doesn't pick up an unrelated parent lockfile.
const monorepoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Load the monorepo-root .env for local dev/build. No-op on Vercel, where env
// vars come from project settings.
loadEnv({ path: join(monorepoRoot, '.env') });

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root: monorepoRoot },
  // Internal packages are shipped as source and transpiled by the app.
  transpilePackages: [
    '@sword/ui',
    '@sword/config',
    '@sword/auth',
    '@sword/billing',
    '@sword/db',
    '@sword/i18n',
    '@sword/email',
  ],
};

export default withNextIntl(nextConfig);
