import { defineConfig, devices } from '@playwright/test';

/**
 * The pages of system administrators. Quickly, with the frontend alone, on port 3001 and with BACKEND_URL=http://localhost:8099:
 * mock/system.mjs answers there and is started here. It is one for all tests, so each test makes its own records.
 * The menu of the mock is small, so these need the real backend: in menu.spec.ts AC-15, AC-16 about the group of a screen, the press on a
 * row, and the search; in programs.spec.ts AC-10, and AC-11 with AC-12. There, set SYSTEM_URL to the frontend and SYSTEM_DB_CONTAINER to
 * the container of its database server: without it no database is made, and the tests of tenants that need one fail.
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
