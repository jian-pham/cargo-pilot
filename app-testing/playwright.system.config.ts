import { defineConfig, devices } from '@playwright/test';

/**
 * The application of system administrators. It needs only that application, started with BACKEND_URL=http://localhost:8099; the
 * calls are answered by mock/system.mjs, which is started here. The mock is one for all tests, so each test makes its own records.
 */
export default defineConfig({
  testDir: './system',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 4,
  reporter: [['list']],
  webServer: { command: 'node mock/system.mjs 8099', port: 8099, reuseExistingServer: true },
  use: { baseURL: process.env.SYSTEM_URL ?? 'http://localhost:3001', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
