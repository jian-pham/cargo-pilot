import { expect, test } from '@playwright/test';
import { call, confirmSave, createDatabase, DB_HOST, DB_PASSWORD, expectChosen, open, uniqueCode } from './session';

const line = (id: number, action: string, tenantCode: string | null, before: object | null, after: object | null) =>
  ({ id, at: { epoch: 1784116800123, local: '2026-07-15T08:00:00.123-04:00', zone: 'America/Toronto', offset: '-04:00' }, by: 'ada', action, tenantCode, before, after });

test('the log is filtered by the tenant in the address', async ({ page }) => {
  const code = uniqueCode('t');
  const database = `cargopilot_${code}`;
  createDatabase(database);
  await call(page, 'post', '/tenants', {
    code, name: 'Initech', customerCode: 'DEMO', country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en',
    packageCode: 'BASIC', startsOn: '2026-01-01', endsOn: null,
    connection: { host: DB_HOST, port: 5432, databaseName: database, username: database, password: DB_PASSWORD, poolSize: 5 },
  });
  await call(page, 'post', `/tenants/${code}/activate`);
  await open(page, '/system/en/log');
  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  await expect(page).toHaveURL(`/system/en/log?tenant=${code}`);
  const rows = page.locator('[data-row-id]');
  await expect(rows.filter({ hasText: 'Tenant activated' }).last()).toContainText('State: Preparing → Active');
  await expect(rows.filter({ hasNotText: code })).toHaveCount(0);
  await page.getByTestId('search').fill('no-such-tenant');
  await page.getByTestId('search').press('Enter');
  await expect(page.getByText('Nothing has been logged for the tenant “no-such-tenant”.')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('search')).toHaveValue(code);
});

test('a change shows on the log at once', async ({ page }) => {
  await open(page, '/system/en/log');
  // The log stays open in its tab, and is asked for again when it is shown.
  const rows = page.locator('[role=tabpanel]:not([hidden]) [data-row-id]');
  await expect(rows.first()).toBeVisible();
  const code = uniqueCode('L').toUpperCase();
  await page.getByTestId('menu-customers').click();
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  await page.keyboard.type(code);
  await page.keyboard.press('Tab');
  await page.keyboard.type('Logged');
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await page.getByTestId('menu-log').click();
  await expect(rows.filter({ hasText: code })).toContainText('Customer added');
});

test.describe('in a browser on another clock', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });
  test('times, values and unknown actions are readable', async ({ page }) => {
    await page.route('**/api/system/log*', (route) => route.fulfill({ json: { meta: { page: 0, size: 50, total: 3 }, data: [
      line(3, 'CHANGE_CONNECTION', 'acme', { host: 'old', port: 5432, databaseName: 'same' }, { host: 'new', port: 5432, databaseName: 'same' }),
      line(2, 'SOMETHING_NEW', null, { loginId: 'grace', active: true }, { loginId: 'grace', active: false }),
      line(1, 'REGISTER', 'acme', null, { host: 'old', unknownField: null }),
    ] } }));
    await open(page, '/system/en/log');
    const row = (id: number) => page.locator(`[data-row-id="${id}"]`);
    await expect(row(3)).toContainText('15/07/2026 08:00:00 (America/Toronto)');
    await expect(row(3)).toContainText('Connection changed');
    await expect(row(3)).toContainText('Host: old → new');
    await expect(row(3)).not.toContainText('Database');
    await expect(row(2)).toContainText('SOMETHING_NEW');
    await expect(row(2)).toContainText('Login ID: grace');
    await expect(row(2)).toContainText('Active: Yes → No');
    await expect(row(1)).toContainText('unknownField: –');
  });
});
