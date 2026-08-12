import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Integration tests connect to a real Mosquitto broker (MQTT_URL).
export default defineConfig({
  resolve: {
    alias: {
      '@ciirc/contracts': fileURLToPath(
        new URL('./packages/contracts/src/index.ts', import.meta.url),
      ),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 40_000,
    // Serialize to avoid broker contention.
    fileParallelism: false,
  },
});
