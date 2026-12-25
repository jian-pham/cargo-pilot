import { defineConfig, devices } from '@playwright/test';

/**
 * The pages of system administrators. Quickly, with the frontend alone, on port 3001 and with BACKEND_URL=http://localhost:8099:
 * mock/system.mjs answers there and is started here. It is one for all tests, so each test makes its own records.
 * With the real backend, set SYSTEM_URL to the frontend and SYSTEM_DB_CONTAINER to the container of its database server: without it no
 * database is made, and the tests of tenants that need one fail. Only there program-rights.spec.ts runs: the mock has no users of a company.
 */
export default defineConfig({
  testDir: './system',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 4,
  reporter: [['list']],
  webServer: { command: 'node mock/system.mjs 8099', port: 8099, reuseExistingServer: true },
  use: { baseURL: process.env.SYSTEM_URL ?? 'http://localhost:3001', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'],
    // Scrollbars that take room, as on Windows: a table must not move when one appears.
    launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } } }],
});
