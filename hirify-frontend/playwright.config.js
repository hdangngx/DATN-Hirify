import { defineConfig } from '@playwright/test'

if (!process.env.E2E_RUN_DIR || !process.env.E2E_API_URL) {
  throw new Error('Use bash scripts/e2e/run.sh from the repository root; an isolated database is required.')
}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  retries: 0,
  timeout: 60000,
  expect: { timeout: 10000 },
  outputDir: `${process.env.E2E_RUN_DIR}/playwright`,
  reporter: [['list', { printSteps: true }], ['json']],
  use: {
    baseURL: process.env.E2E_WEB_URL,
    channel: process.env.E2E_BROWSER_CHANNEL || 'chrome',
    headless: true,
    screenshot: 'off',
    video: 'off',
    trace: 'off',
  },
})
