import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 35000,
  expect: { timeout: 8000 },
  use: {
    baseURL: process.env.TEST_URL || 'http://127.0.0.1:3000',
    viewport: { width: 1440, height: 940 },
    launchOptions: {
      executablePath:
        process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    },
  },
})
