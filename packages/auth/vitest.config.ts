import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Load the monorepo-root .env so integration tests get DATABASE_URL.
config({ path: '../../.env' });

export default defineConfig({
  test: {
    include: ['__tests__/**/*.test.ts'],
    testTimeout: 20000,
    // Test-only values so Better Auth boots without a real deployment config.
    env: {
      BETTER_AUTH_URL: 'http://localhost:3000',
      BETTER_AUTH_SECRET: 'test-only-secret-never-used-outside-vitest',
    },
  },
});
