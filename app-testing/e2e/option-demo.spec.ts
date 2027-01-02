import { expect, type Page, test } from '@playwright/test';
import { expectToFit } from '../narrow';
import { confirmSave, openScreen, signIn } from './session';

/** The three screens that show what an option can change (02-design/option-effects.md). Choices are tried on the screen, so no company is changed. */
const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');
const field = (page: Page, name: string) => shown(page).getByTestId(`field-${name}`);
const header = (page: Page, name: string) => shown(page).locator(`[role=columnheader][data-col-id="${name}"]`);
const uniqueNumber = () => `D${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();

async function choose(page: Page, option: string, choice: string) {
  await shown(page).getByTestId(`try-${option}`).click();
  await page.getByRole('option', { name: choice }).click();
  await expect(shown(page).getByTestId(`try-${option}`)).toContainText(choice);
}
const save = (page: Page) => shown(page).getByTestId('action-submit').click();
async function start(page: Page, tenant: string, code: string) {
  await page.goto('/login');
  await signIn(page, tenant, 'admin');
  await openScreen(page, code, 'ACC');
}
async function fill(page: Page, values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) await field(page, name).fill(value);
}

test('option-demo AC-1, AC-7 a form follows the country of the company, and each choice at once', async ({ page }) => {
  await start(page, 'globex', 'ACC_OPR_DFM');
  await expect(shown(page).getByLabel('RFC')).toBeVisible();
  await expect(shown(page).getByLabel('IVA %')).toBeVisible();
  await choose(page, 'demo.tax', 'VAT, added to the price');
  await expect(shown(page).getByLabel('VAT number')).toBeVisible();
  await choose(page, 'demo.tax', 'No tax');
  await expect(field(page, 'taxNumber')).toHaveCount(0);
  await expect(field(page, 'lines[0].vatPercent')).toHaveCount(0);

  await expect(field(page, 'city')).toBeVisible();
  await choose(page, 'demo.place', 'By port, required');
  await expect(field(page, 'city')).toHaveCount(0);
  await expect(field(page, 'rate')).toHaveCount(0);
  await choose(page, 'demo.currency', 'Any, with a rate');
  await expect(field(page, 'rate')).toBeVisible();

  // Everything that is missing is said at once: what the form asks, and what an option asks.
  await save(page);
  for (const name of ['number', 'customer', 'port', 'lines[0].amount']) await expect(field(page, name), name).toHaveAccessibleDescription('Required');
  await fill(page, { port: 'Veracruz' });
  await expect(field(page, 'port')).toHaveAccessibleDescription('');

  await choose(page, 'demo.summary', 'Hidden');
  await expect(shown(page).getByTestId('order-sums')).toHaveCount(0);
  await shown(page).getByTestId('action-forget-tried').click();
  await expect(shown(page).getByLabel('RFC')).toBeVisible();
  await expect(shown(page).getByTestId('order-sums')).toBeVisible();
});

test('option-demo AC-4, AC-5, AC-8 before and after saving', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFM');
  await choose(page, 'demo.number', 'Given by the system');
  await choose(page, 'demo.limit', 'Asks before saving');
  await choose(page, 'demo.notify', 'Made with each new order');
  await choose(page, 'demo.ask', 'Reminds to look at the amounts');
  await expect(field(page, 'number')).toHaveCount(0);
  const customer = uniqueNumber();
  await fill(page, { customer, 'lines[0].description': 'Ocean freight', 'lines[0].amount': '1,500' });
  await save(page);
  await expect(page.getByRole('alertdialog')).toContainText('Have you looked at the amounts?');
  await confirmSave(page);
  const warning = page.getByRole('alertdialog').filter({ hasText: 'Save anyway?' });
  await expect(warning).toContainText('the limit is 1,000');
  await warning.getByTestId('action-confirm').click();
  await expect(shown(page).getByText(/^Demo order AUTO-\d{5}$/)).toBeVisible();
  await expect(shown(page).getByTestId('order-sums')).toContainText('1,500.00 CAD');
  await expect(shown(page).getByTestId('order-sums')).toContainText('Tasks for the accountant1');

  await shown(page).getByTestId('action-new').click();
  await choose(page, 'demo.limit', 'Cannot be saved');
  await fill(page, { customer, 'lines[0].description': 'Ocean freight', 'lines[0].amount': '1500' });
  await save(page);
  await confirmSave(page);
  await expect(field(page, 'customer')).toHaveAccessibleDescription(/the limit is 1,000/);

  await choose(page, 'demo.limit', 'Is saved');
  await choose(page, 'demo.next', 'Starts another one');
  await save(page);
  await confirmSave(page);
  await expect(field(page, 'customer')).toHaveValue('');
  await choose(page, 'demo.next', 'Goes to the list');
  await fill(page, { customer, 'lines[0].description': 'Ocean freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(page.getByTestId('tab-ACC_OPR_DGR')).toHaveAttribute('aria-selected', 'true');
  await expect(shown(page).getByRole('gridcell', { name: customer }).first()).toBeVisible();
});

test('option-demo a new order needs an amount, and the backend says so at the line', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFM');
  const number = uniqueNumber();
  await fill(page, { number, customer: number, 'lines[0].description': 'Freight', 'lines[0].amount': '0' });
  await save(page);
  await confirmSave(page);
  await expect(field(page, 'lines[0].amount')).toHaveAccessibleDescription('Must be greater than zero.');
  await fill(page, { 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText(`Demo order ${number}`)).toBeVisible();
});

test('option-demo what an option requires is still required when Save is pressed again', async ({ page }) => {
  await start(page, 'globex', 'ACC_OPR_DFM');
  const number = uniqueNumber();
  await fill(page, { number, customer: number, taxNumber: 'AAA010101AAA', 'lines[0].description': 'Freight', 'lines[0].amount': '10', 'lines[0].vatPercent': '' });
  for (let press = 0; press < 3; press++) {
    await save(page);
    await expect(field(page, 'lines[0].vatPercent')).toHaveAccessibleDescription('Required');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  }
  await expect(shown(page).getByText(`Demo order ${number}`)).toHaveCount(0);
});

test('option-demo AC-9 an option keeps an order from being deleted', async ({ page }) => {
  await start(page, 'globex', 'ACC_OPR_DFM');
  await choose(page, 'demo.delete', 'Only one without tax');
  const number = uniqueNumber();
  const remove = async () => { await shown(page).getByTestId('action-delete').click(); await page.getByRole('alertdialog').getByTestId('action-confirm').click(); };
  await fill(page, { number, customer: number, taxNumber: 'AAA010101AAA', 'lines[0].description': 'Freight', 'lines[0].amount': '10', 'lines[0].vatPercent': '16' });
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText(`Demo order ${number}`)).toBeVisible();
  await remove();
  await expect(shown(page).getByText('An order with tax cannot be deleted.')).toBeVisible();

  await shown(page).getByTestId('action-new').click();
  await choose(page, 'demo.tax', 'No tax');
  await fill(page, { number: `${number}N`, customer: number, 'lines[0].description': 'Freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText(`Demo order ${number}N`)).toBeVisible();
  await remove();
  await expect(shown(page).getByText('New demo order')).toBeVisible();
});

test('option-demo AC-6, AC-7 a form with a table: the column goes and comes, and an order keeps its choices', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFG');
  await expect(header(page, 'amount')).toBeVisible();
  await expect(header(page, 'vatPercent')).toHaveCount(0);
  await choose(page, 'demo.tax', 'IVA, added, and 4% kept back');
  await expect(header(page, 'vatPercent')).toContainText('IVA %');
  const number = uniqueNumber();
  await fill(page, { number, customer: 'Delta', taxNumber: 'AAA010101AAA' });
  for (const [column, text] of [['description', 'Trucking'], ['amount', '1000'], ['vatPercent', '16']] as const) {
    await field(page, 'lines').locator(`[data-col-id="${column}"][role=gridcell]`).first().click();
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
  }
  await save(page);
  await confirmSave(page);
  const sums = shown(page).getByTestId('order-sums');
  await expect(sums).toContainText('160.00 CAD');
  await expect(sums).toContainText('40.00 CAD');
  await expect(sums).toContainText('1,120.00 CAD');

  // Another choice counts for the next order, not for this one.
  await choose(page, 'demo.tax', 'No tax');
  await expect(shown(page).getByLabel('RFC')).toHaveValue('AAA010101AAA');
  await shown(page).getByTestId('action-new').click();
  await expect(field(page, 'taxNumber')).toHaveCount(0);
});

test('a line that is added and removed again leaves nothing to save', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFG');
  const rows = field(page, 'lines').locator('[data-col-id="amount"][role=gridcell]');
  await expect(rows).toHaveCount(1);
  await shown(page).getByTestId('action-add-line').click();
  await expect(rows).toHaveCount(2);
  await shown(page).getByTestId('action-remove-line').click();
  await expect(rows).toHaveCount(1);
  await page.getByTestId('tab-ACC_OPR_DFG').click({ button: 'right' });
  await page.getByTestId('action-close').click();
  await expect(page.getByTestId('tab-ACC_OPR_DFG')).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('a press on "Add line" while the table is still loading takes no line away', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await page.route('**/_next/static/**', async (route) => { await new Promise((done) => setTimeout(done, 1500)); await route.continue(); });
  await openScreen(page, 'ACC_OPR_DFG', 'ACC');
  await shown(page).getByTestId('action-add-line').click();
  await expect(header(page, 'amount'), 'the table came after the press').toHaveCount(0);
  await expect(header(page, 'amount')).toBeVisible();
  await expect(shown(page).getByTestId('action-remove-line')).toBeEnabled();
});

/** ADR 0043: the screens never say what was changed, so a line that loses its id would be deleted and made again. */
test('a line of an order keeps its id in the form with a table and in the list', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFG');
  const number = uniqueNumber();
  const lines = field(page, 'lines');
  const cell = (row: number, column: string) => lines.locator(`[data-col-id="${column}"][role=gridcell]`).nth(row);
  const type = async (row: number, column: string, text: string) => { await cell(row, column).click(); await page.keyboard.type(text); await page.keyboard.press('Enter'); };
  const ids = async (send: () => Promise<unknown>, path: RegExp) => {
    const answer = page.waitForResponse((response) => path.test(response.url()) && response.request().method() !== 'GET');
    await send();
    const { data } = await (await answer).json();
    return ((Array.isArray(data) ? data[0] : data).lines as { id: number; amount: string }[]);
  };
  const submit = async () => { await save(page); await confirmSave(page); };
  await fill(page, { number, customer: number });
  await type(0, 'description', 'Freight');
  await type(0, 'amount', '10');
  await shown(page).getByTestId('action-add-line').click();
  await type(1, 'description', 'Trucking');
  await type(1, 'amount', '20');
  const made = await ids(submit, /demo-orders$/);
  expect(made.map(({ amount }) => amount)).toEqual(['10.00', '20.00']);

  await type(1, 'amount', '30');
  const changed = await ids(submit, /demo-orders\/\d+$/);
  expect(changed).toEqual([made[0], { ...made[1], amount: '30.00' }]);

  await openScreen(page, 'ACC_OPR_DGR', 'ACC');
  await shown(page).getByRole('row').filter({ hasText: number }).locator('[role=gridcell][data-col-id="customer"]').dblclick();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Echo');
  await page.keyboard.press('Enter');
  const inTable = await ids(async () => { await shown(page).getByTestId('action-table-save').click(); await confirmSave(page); }, /demo-orders\/changes$/);
  expect(inTable).toEqual(changed);
});

test('a row of a table that gets its old value back waits no longer, and looks so', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFM');
  const number = uniqueNumber();
  await fill(page, { number, customer: number, 'lines[0].description': 'Freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText(`Demo order ${number}`)).toBeVisible();
  await openScreen(page, 'ACC_OPR_DGR', 'ACC');
  const row = shown(page).getByRole('row').filter({ hasText: number });
  const saveTable = shown(page).getByTestId('action-table-save');
  const type = async (text: string) => {
    await row.locator('[role=gridcell][data-col-id="customer"]').dblclick();
    await page.keyboard.press('Control+A');
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
  };
  await type(`${number}3`);
  await expect(saveTable).toHaveText('Save (1)');
  await expect(row).not.toHaveCSS('box-shadow', 'none');
  await type(number);
  await expect(saveTable).toHaveText('Save');
  await expect(saveTable).toBeDisabled();
  await expect(row).toHaveCSS('box-shadow', 'none');
  await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('option-demo AC-6, AC-7, AC-8 a table: columns follow the options, cells the choices of their order', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFM');
  const [city, port] = [uniqueNumber(), uniqueNumber()];
  await fill(page, { number: city, customer: city, city: 'Toronto', 'lines[0].description': 'Freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await shown(page).getByTestId('action-new').click();
  await choose(page, 'demo.place', 'By port, required');
  await fill(page, { number: port, customer: port, port: 'Halifax', 'lines[0].description': 'Freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText(`Demo order ${port}`)).toBeVisible();

  await openScreen(page, 'ACC_OPR_DGR', 'ACC');
  await expect(header(page, 'port')).toBeVisible();
  await expect(header(page, 'city')).toHaveCount(0);
  await expect(header(page, 'taxNumber')).toHaveCount(0);
  await expect(header(page, 'net')).toBeVisible();
  await choose(page, 'demo.columns', 'The most important ones');
  await expect(header(page, 'net')).toHaveCount(0);

  const cell = (number: string, column: string) => shown(page).getByRole('row').filter({ hasText: number }).locator(`[role=gridcell][data-col-id="${column}"]`);
  await cell(port, 'port').dblclick();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Montreal');
  await page.keyboard.press('Enter');
  // That order has a city, so there is nothing to type here.
  await cell(city, 'port').dblclick();
  await expect(shown(page).getByRole('grid').locator('input')).toHaveCount(0);
  await choose(page, 'demo.ask', 'Reminds to look at the amounts');
  await shown(page).getByTestId('action-table-save').click();
  await expect(page.getByRole('alertdialog')).toContainText('Have you looked at the amounts?');
  await confirmSave(page);
  await expect(shown(page).getByTestId('action-table-save')).toHaveText('Save');
  await expect(cell(port, 'port')).toHaveText('Montreal');
});

test('an order is confirmed, issued and cancelled, and can then only be read', async ({ page }) => {
  await start(page, 'acme', 'ACC_OPR_DFM');
  const number = uniqueNumber();
  const actions = shown(page).getByTestId('order-actions');
  const act = async (action: string, state: string) => {
    await shown(page).getByTestId(`action-${action}-order`).click();
    await page.getByRole('alertdialog').getByTestId('action-confirm').click();
    await expect(actions).toContainText(state);
  };
  await fill(page, { number, customer: number, 'lines[0].description': 'Freight', 'lines[0].amount': '10' });
  await save(page);
  await confirmSave(page);
  await expect(actions).toContainText('Draft');

  // An action takes the order as it was saved, so it waits for what is typed.
  await fill(page, { note: 'Call first' });
  await expect(shown(page).getByTestId('action-confirm-order')).toBeDisabled();
  await save(page);
  await confirmSave(page);
  await act('confirm', 'Confirmed');
  await expect(field(page, 'customer')).toBeEnabled();
  // The message slides in from beside a narrow window.
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  await expectToFit(page, 'a confirmed order');
  await page.setViewportSize({ width: 1280, height: 900 });

  await act('issue', 'Issued');
  await expect(shown(page).getByTestId('invoice-number')).toHaveText(/^Invoice number: \S+$/);
  await expect(field(page, 'customer')).toBeDisabled();
  await expect(shown(page).getByTestId('action-submit')).toHaveCount(0);
  await expect(shown(page).getByTestId('action-delete')).toHaveCount(0);
  await act('cancel', 'Cancelled');

  await openScreen(page, 'ACC_OPR_DGR', 'ACC');
  const row = shown(page).getByRole('row').filter({ hasText: number });
  await expect(row).toContainText('Cancelled');
  await row.locator('[role=gridcell][data-col-id="customer"]').dblclick();
  await expect(shown(page).getByRole('grid').locator('input')).toHaveCount(0);
});
