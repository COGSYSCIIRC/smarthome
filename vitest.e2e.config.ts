import { defineConfig } from 'vitest/config';

// End-to-end tests drive the full running Docker stack via the Caddy entrypoint.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/e2e/**/*.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
