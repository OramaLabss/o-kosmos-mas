import { defineConfig, devices } from '@playwright/test';

const includeWebkit = process.env.PLAYWRIGHT_INCLUDE_WEBKIT === '1';

export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/integration/**'],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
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
  webServer: {
    command: 'npx vite --mode e2e --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/welcome',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      VITE_SUPABASE_URL: 'https://mock.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'mock-anon-key-for-playwright-e2e',
    },
  },
});
