import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    env: {
      JWT_SECRET:
        process.env.JWT_SECRET ??
        'integration-test-jwt-secret-minimum-length-32-chars',
    },
  },
})
