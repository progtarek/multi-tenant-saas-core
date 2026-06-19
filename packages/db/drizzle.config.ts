import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// Single source of secrets for local tooling: the monorepo-root .env.
config({ path: '../../.env' });

export default defineConfig({
  schema: './src/schema/index.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    // Migrations run against the DIRECT (unpooled) endpoint — pgBouncer pooling
    // is unreliable for DDL/advisory locks.
    url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL ?? '',
  },
  strict: true,
  verbose: true,
});
