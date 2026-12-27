import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': path.resolve('src'), 'server-only': path.resolve('tests/empty.ts') } },
  test: { globalSetup: './tests/emulators.ts', fileParallelism: false, testTimeout: 20_000, hookTimeout: 20_000, teardownTimeout: 3000, include: [process.env.LOAD ? 'tests/load.ts' : 'tests/**/*.test.ts'] },
})
