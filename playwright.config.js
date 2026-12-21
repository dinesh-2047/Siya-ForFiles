import { defineConfig } from '@playwright/test'
import fs from 'node:fs'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    baseURL: process.env.BASE || 'http://localhost:3000',
    launchOptions: {
      executablePath: fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    },
    screenshot: 'only-on-failure',
  },
})
