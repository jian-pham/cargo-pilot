import { expect, test } from '@playwright/test';
import { HAS_LOG, lineWith, newTrace } from '../web-log';
import { cell, confirmSave, open, row, typeInto, uniqueCode } from './session';

const customers = /\/api\/system\/customers\?/;
/** No row can be drawn from this, so the page throws. */
const BROKEN = { json: { data: [null], meta: { page: 0, size: 50, total: 1 } } };
const refusal = (status: number, code: string, trace: string) => ({ json: { status, code, message: 'Refused by the test.', detail: '', fields: [] }, status, headers: { 'x-trace-id': trace } });

test('errors AC-1: a page that crashes leaves the text in the other tab, and opens again', async ({ page }) => {
  await open(page, '/system/en/packages');
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'name', 'Half typed');
  await page.route(customers, (route) => route.fulfill(BROKEN));
  await page.getByTestId('menu-customers').click();
  await expect(page.getByTestId('screen-crashed')).toBeVisible();
  await page.getByTestId('tab-packages').click();
  await expect(cell(page, 'new-1', 'name')).toHaveText('Half typed');
  await page.getByTestId('tab-customers').click();
  await page.unroute(customers);
  await page.getByTestId('action-open-again').click();
  await expect(page.getByTestId('screen-crashed')).toHaveCount(0);
  await expect(page.getByRole('grid').filter({ visible: true }).getByRole('row').nth(1)).toBeVisible();
});

test('errors AC-2 and AC-5: a failed list offers to try again, and a crash after it is one line of the log', async ({ page }) => {
  await open(page, '/system/en/packages');
  const trace = newTrace();
  await page.route(customers, (route) => route.fulfill(refusal(500, 'unexpected', trace)));
  await page.getByTestId('menu-customers').click();
  const failed = page.getByTestId('read-failed');
  await expect(failed.getByTestId('status-code')).toHaveText('500');
  await expect(failed.getByRole('textbox')).toHaveValue(trace);
  await page.unroute(customers);
  await page.route(customers, (route) => route.fulfill(BROKEN));
  const [report] = await Promise.all([page.waitForRequest('**/api/web-errors'), failed.getByTestId('action-retry').click()]);
  await expect(page.getByTestId('screen-crashed')).toBeVisible();
  expect((await report.response())!.status()).toBe(204);
  expect(report.postDataJSON()).toMatchObject({ screen: 'customers', address: '/system/en/customers', user: 'sysadmin', traceId: trace });
  test.skip(!HAS_LOG, 'WEB_LOG or WEB_CONTAINER says where the log is');
  expect(await lineWith(trace)).toMatchObject({ screen: 'customers', user: 'sysadmin', claimed: true });
});

test('errors AC-3: signing in that fails on the server names the trace id', async ({ page }) => {
  const trace = newTrace();
  await page.route('**/api/system/auth/login', (route) => route.fulfill(refusal(500, 'unexpected', trace)));
  await page.goto('/system/login');
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page.getByTestId('trace-id')).toContainText(trace);
});

test('errors AC-3: a table that is refused with 500 keeps what was typed, and names the trace id', async ({ page }) => {
  await open(page, '/system/en/packages');
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'name', 'Typed with care');
  await typeInto(page, 'new-1', 'code', 'E2E500');
  await typeInto(page, 'new-1', 'maxUsers', '5');
  const trace = newTrace();
  await page.route('**/api/system/packages/changes', (route) => route.fulfill(refusal(500, 'unexpected', trace)));
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByTestId('status-code')).toHaveText('500');
  await expect(page.getByTestId('trace-id')).toContainText(trace);
  await expect(cell(page, 'new-1', 'name')).toHaveText('Typed with care');
});

test('401: with something typed, the administrator signs in on top of the page, and the save goes on', async ({ page, context }) => {
  const code = uniqueCode('S').toUpperCase();
  await open(page, `/system/en/customers?q=${code}`);
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'code', code);
  await typeInto(page, 'new-1', 'name', 'Typed before the end');
  await context.clearCookies();
  // The access token is in memory, so the backend must refuse it, once.
  await page.route('**/api/system/customers/changes', (route) => route.fulfill({ status: 401, json: { status: 401, code: 'unauthenticated', message: '', detail: '', fields: [] } }), { times: 1 });
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  const asked = page.getByTestId('session-ended');
  await asked.getByLabel('Password').fill('cargopilot');
  await asked.getByTestId('action-submit').click();
  await expect(asked).toBeHidden();
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await expect(row(page, code).or(page.getByRole('gridcell', { name: code })).first()).toBeVisible();
});
