import { defineConfig, devices } from '@playwright/test';

const includeWebkit = process.env.PLAYWRIGHT_INCLUDE_WEBKIT === '1';

export default defineConfig({
  testDir: './e2e/integration',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-integration' }]],
  use: {
    baseURL: process.env.INTEGRATION_BASE_URL ?? 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'] },
    },
    ...(includeWebkit
      ? [
          {
            name: 'webkit-desktop',
            use: { ...devices['Desktop Safari'] },
          },
          {
            name: 'webkit-mobile',
            use: { ...devices['iPhone 14'] },
          },
        ]
      : []),
  ],
});
