import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Load the monorepo-root .env so integration tests get DATABASE_URL.
config({ path: '../../.env' });

export default defineConfig({
  test: {
    include: ['__tests__/**/*.test.ts'],
    testTimeout: 20000,
  },
});
