import type { NextConfig } from 'next';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pin the workspace root so Next doesn't pick up an unrelated parent lockfile.
const monorepoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root: monorepoRoot },
  // Internal packages are shipped as source and transpiled by the app.
  transpilePackages: ['@sword/ui', '@sword/config'],
};

export default nextConfig;
