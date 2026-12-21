import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests/site',
  workers: 1,
  timeout: 30000,
  webServer: process.env.SIYA_SITE
    ? undefined
    : { command: 'npm start', port: 3412, env: { PORT: '3412' } },
  use: {
    baseURL: process.env.SIYA_SITE || 'http://localhost:3412',
    launchOptions: {
      executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    },
  },
})
