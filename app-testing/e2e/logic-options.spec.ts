import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import { confirmSave, openScreen, panel, signIn } from './session';

// They set the logic of the same company, so they take turns.
test.describe.configure({ mode: 'default' });

/** Sets the logic of globex as the system administrator. What is left out follows the product. */
async function logicOf(request: APIRequestContext) {
  const login = await request.post('/api/system/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
  const path = '/api/system/tenants/globex/logic';
  return async (values: Record<string, string>) => {
    const { version } = (await (await request.get(path, { headers })).json()).data;
    const answer = await request.put(path, { headers, data: { version, values } });
    expect(answer.ok(), await answer.text()).toBe(true);
  };
}
const uniqueNumber = () => `E${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();
const lines = (page: Page) => panel(page).getByTestId('field-lines');
const cell = (page: Page, row: number, column: string) => lines(page).locator(`[data-col-id="${column}"][role=gridcell]`).nth(row);

async function typeLine(page: Page, row: number, ...texts: string[]) {
  for (const [i, column] of ['description', 'amount', 'vatPercent'].entries()) {
    await cell(page, row, column).click();
    await page.keyboard.type(texts[i]!);
    await page.keyboard.press('Enter');
  }
}
/** A new bill of one customer in the currency of the company, with its lines, not saved yet. */
async function fillBill(page: Page, ...typed: [string, string, string][]) {
  await page.getByTestId('action-new').filter({ visible: true }).click();
  const number = uniqueNumber();
  await panel(page).getByTestId('field-number').fill(number);
  await panel(page).getByTestId('field-customerId').fill('SEED-0001');
  await page.getByRole('option', { name: /SEED-0001/ }).click();
  await panel(page).getByTestId('field-currency').fill('MXN');
  await page.getByRole('option', { name: /^MXN/ }).click();
  await expect(panel(page).getByTestId('field-rate')).toHaveCount(0);
  for (const [row, line] of typed.entries()) {
    if (row > 0) await lines(page).getByTestId('action-add-line').click();
    await typeLine(page, row, ...line);
  }
  return number;
}
const submit = async (page: Page) => { await panel(page).getByTestId('action-submit').click(); await confirmSave(page); };
const start = async (page: Page) => { await page.goto('/login'); await signIn(page, 'globex', 'admin'); await openScreen(page, 'ACC_OPR_TRL', 'ACC'); };

test('options AC-1, AC-2 VAT is worked out as the company chose, and a bill keeps its way', async ({ page, request }) => {
  const set = await logicOf(request);
  try {
    await set({ 'bill.vat': 'PER_RATE' });
    await start(page);
    const number = await fillBill(page, ['Ocean freight', '1,000.00', '16'], ['Trucking', '200.50', '8']);
    // What was typed is seen in the table, with its commas.
    await expect(cell(page, 0, 'amount')).toHaveText('1,000.00');
    await expect(panel(page).getByTestId('field-vat')).toHaveCount(0);
    await submit(page);
    await expect(panel(page).getByRole('heading', { name: number })).toBeVisible();
    // 160.00 and 16.04.
    await expect(panel(page)).toContainText('176.04 MXN');
    await expect(panel(page)).toContainText('1,376.54 MXN');

    await set({ 'bill.vat': 'BY_HAND' });
    await panel(page).getByTestId('action-edit').click();
    await expect(panel(page).getByTestId('vat-worked-out')).toContainText('one line for each percentage');
    // The last cell is still open when Save is pressed.
    await cell(page, 0, 'amount').click();
    await page.keyboard.type('2000');
    await submit(page);
    await expect(panel(page).getByTestId('action-edit')).toBeVisible();
    await expect(panel(page)).toContainText('336.04 MXN');

    await page.getByTestId('action-close-panel').filter({ visible: true }).click();
    await page.getByTestId('action-new').filter({ visible: true }).click();
    await expect(panel(page).getByTestId('field-vat')).toBeVisible();
  } finally {
    await set({});
  }
});

test('options AC-6 above the credit limit it asks first, or refuses', async ({ page, request }) => {
  const set = await logicOf(request);
  try {
    await set({ 'bill.vat': 'ONE_LINE', 'bill.credit': 'WARN', 'bill.credit-limit': '1' });
    await start(page);
    const number = await fillBill(page, ['Ocean freight', '100', '0']);
    await submit(page);
    const question = page.getByRole('alertdialog').filter({ hasText: 'Save anyway?' });
    await expect(question).toContainText('and the limit is');
    await question.getByTestId('action-confirm').click();
    await expect(panel(page).getByRole('heading', { name: number })).toBeVisible();

    await set({ 'bill.vat': 'ONE_LINE', 'bill.credit': 'REFUSE', 'bill.credit-limit': '1' });
    await page.getByTestId('action-close-panel').filter({ visible: true }).click();
    await fillBill(page, ['Ocean freight', '100', '0']);
    await submit(page);
    await expect(panel(page).getByTestId('field-customerId')).toHaveAccessibleDescription(/and the limit is/);
    await expect(question).toHaveCount(0);
  } finally {
    await set({});
  }
});

test('what is wrong in a line is said before and after it is sent, and a line can be removed', async ({ page, request }) => {
  const set = await logicOf(request);
  try {
    await set({ 'bill.vat': 'ONE_LINE' });
    await start(page);
    await fillBill(page, ['Ocean freight', '1.234', '0'], ['Too much', 'abc', '0']);
    await panel(page).getByTestId('action-submit').click();
    await expect(lines(page)).toContainText('Line 2, Amount: Not valid.');
    await cell(page, 1, 'amount').click();
    await lines(page).getByTestId('action-remove-line').click();
    await expect(lines(page).getByText('Too much')).toHaveCount(0);
    await submit(page);
    await expect(lines(page)).toContainText('Line 1, Amount: At most 2 decimals in this currency.');
    await typeLine(page, 0, 'Ocean freight', '1.23', '0');
    await submit(page);
    await expect(panel(page).getByTestId('action-edit')).toBeVisible();
  } finally {
    await set({});
  }
});

test('lines that are undone, pasted or refused stay the same in the table and in what is saved', async ({ page, request, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const set = await logicOf(request);
  try {
    await set({ 'bill.vat': 'ONE_LINE' });
    await start(page);
    await fillBill(page, ['Ocean freight', '1.234', '0'], ['Trucking', '5', '0']);
    await submit(page);
    await expect(lines(page)).toContainText('Line 1, Amount: At most 2 decimals');
    // The refusal goes with its line, not to the one that takes its place.
    await cell(page, 0, 'amount').click();
    await lines(page).getByTestId('action-remove-line').click();
    await expect(lines(page).getByText('At most 2 decimals')).toHaveCount(0);

    await lines(page).getByTestId('action-add-line').click();
    await expect(cell(page, 1, 'description')).toBeVisible();
    await page.keyboard.press('Control+Z');
    await expect(cell(page, 1, 'description')).toHaveCount(0);

    // Said, not cut off.
    await page.evaluate(() => navigator.clipboard.writeText(Array.from({ length: 51 }, (_, i) => `Paste ${i}\t1\t0`).join('\r\n')));
    await cell(page, 0, 'description').click();
    await page.keyboard.press('Control+V');
    await panel(page).getByTestId('action-submit').click();
    await expect(lines(page)).toContainText('A bill has at most 50 lines.');
    await cell(page, 0, 'description').click();
    await lines(page).getByTestId('action-remove-line').click();
    await submit(page);
    await expect(panel(page).getByTestId('action-edit')).toBeVisible();
    await expect(panel(page)).toContainText('50.00 MXN');
  } finally {
    await set({});
  }
});

test('options AC-5 the administrator of a company reads the choices and changes nothing', async ({ page, request }) => {
  const set = await logicOf(request);
  try {
    await set({ 'bill.vat': 'PER_RATE' });
    await page.goto('/login');
    await signIn(page, 'globex', 'admin');
    await openScreen(page, 'ADM_SYS_OPT', 'ADM');
    const vat = page.getByTestId('logic-bill.vat');
    await expect(vat).toContainText('Worked out, as one VAT line for each percentage');
    await expect(vat).toContainText('Trial bills');
    await expect(vat.locator('button, input')).toHaveCount(0);
    await expect(page.getByTestId('logic-bill.credit-limit')).toContainText('Default: 0');
  } finally {
    await set({});
  }
});
