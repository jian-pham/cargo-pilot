import { expect, type Page, type Route, test } from '@playwright/test';
import { expectToFit } from '../narrow';
import { confirmSave, openRow, openScreen, signIn } from './session';

/** The large screen of the option demo (02-design/demo-bill-of-lading.md). Choices are tried on the screen, so no company is changed. */
/** A table in a hidden tab has such panels of its own. */
const shown = (page: Page) => page.locator('main [role=tabpanel]:not([hidden], [hidden] *)').first();
const field = (page: Page, name: string) => shown(page).getByTestId(`field-${name}`);
const uniqueNumber = () => `B${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();
const part = (page: Page, key: string) => shown(page).getByTestId(`part-${key}`);

async function choose(page: Page, option: string, choice: string) {
  await shown(page).getByTestId(`try-${option}`).click();
  await page.getByRole('option', { name: choice, exact: true }).click();
  await expect(shown(page).getByTestId(`try-${option}`)).toContainText(choice);
}
async function start(page: Page, tenant = 'acme') {
  await page.goto('/login');
  await signIn(page, tenant, 'admin');
  await page.goto('/u/0/en/ACC_OPR_DBL_new');
  await expect(field(page, 'customer')).toBeVisible();
}
/** Adds a line and types into its cells, from the first one on. */
async function addLine(page: Page, table: string, cells: string[]) {
  await shown(page).getByTestId(`action-add-${table}`).click();
  for (const cell of cells) {
    if (cell) await page.keyboard.type(cell);
    await page.keyboard.press('Tab');
  }
}
/** One cell of a table of freight, by its line from 0 on. */
const cell = (page: Page, table: string, line: number, column: string) => field(page, table).locator(`[data-r="${line}"] [data-col-id="${column}"]`);
async function shows(page: Page, table: string, line: number, texts: Record<string, string>) {
  for (const [column, text] of Object.entries(texts)) await expect(cell(page, table, line, column), `${column} of line ${line} in ${table}`).toHaveText(text);
}
async function typeInto(page: Page, table: string, line: number, cells: Record<string, string>) {
  for (const [column, text] of Object.entries(cells)) {
    await cell(page, table, line, column).click();
    await page.keyboard.type(text);
    await page.keyboard.press('Tab');
  }
}
/** Adds a charge below the others, which fills in its line, and types over what was filled in. */
async function addCharge(page: Page, table: string, line: number, code: string, cells: Record<string, string> = {}) {
  await addLine(page, table, [code]);
  await shows(page, table, line, { code });
  await typeInto(page, table, line, cells);
}
/** A new bill in a window in which every column of the freight is in sight: one out of sight is not drawn. */
async function startFreight(page: Page, typed: Record<string, string> = {}) {
  await page.setViewportSize({ width: 1900, height: 1000 });
  await start(page);
  for (const [name, text] of Object.entries({ number: uniqueNumber(), customer: 'Delta', agent: 'Foxtrot', ...typed })) await field(page, name).fill(text);
  await shown(page).getByTestId('action-options').click();
}
const press = (page: Page, table: string, button: string) => shown(page).getByTestId(`action-${table}-${button}`).click();
const tick = (page: Page, table: string, line: number) => field(page, table).locator(`[data-r="${line}"]`).getByRole('checkbox').click();
const sums = (page: Page) => shown(page).getByTestId('bl-sums');
async function save(page: Page) {
  await shown(page).getByTestId('action-submit').click();
  await confirmSave(page);
}

test('a bill of lading is saved with the lines of every tab, and opened again', async ({ page }) => {
  await start(page);
  const number = uniqueNumber();
  await field(page, 'number').fill(number);
  await field(page, 'customer').fill('Delta');
  await field(page, 'packages').fill('3');
  await part(page, 'containers').click();
  await addLine(page, 'containers', ['TCLU1234567', '40HC', 'S1', '10', '1,000.5', '2']);
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'OFR', { rate: '1000' });
  await addCharge(page, 'costs', 0, 'OFR', { rate: '700' });
  await save(page);
  await expect(shown(page).getByRole('heading', { name: number })).toBeVisible();
  await expect(shown(page).getByTestId('bl-sums')).toContainText('300.00 CAD');

  await page.reload();
  await expect(field(page, 'packages')).toHaveValue('3');
  await part(page, 'containers').click();
  await expect(field(page, 'containers').getByRole('gridcell', { name: '1,000.5' })).toBeVisible();
  // Saved again from another tab: the table that is out of sight is drawn anew, with all its cells.
  await part(page, 'booking').click();
  await field(page, 'agent').fill('Foxtrot');
  await save(page);
  await expect(page.getByText(`${number} was saved.`)).toBeVisible();
  await expect(field(page, 'agent')).toHaveValue('Foxtrot');
  await part(page, 'containers').click();
  await expect(field(page, 'containers').getByRole('gridcell', { name: '1,000.5' })).toBeVisible();
  await shown(page).getByTestId('action-delete').click();
  await page.getByRole('alertdialog').getByTestId('action-confirm').click();
  await expect(page.getByTestId('tab-ACC_OPR_DBL')).toHaveAttribute('aria-selected', 'true');
});

test('the options change boxes, tabs, tables and what is saved', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.number', 'Given by the system');
  await choose(page, 'bl.parties', 'When empty, the customer and the consignee');
  await choose(page, 'bl.totals', 'Added up from the containers');
  await choose(page, 'bl.tax', 'VAT, by the percentage of each charge');
  await choose(page, 'bl.parts', 'Without marks, costs and profit');
  for (const gone of ['number', 'packages', 'weightKg', 'volumeCbm']) await expect(field(page, gone), gone).toHaveCount(0);
  await expect(part(page, 'marks')).toHaveCount(0);
  await field(page, 'customer').fill('Delta');
  await part(page, 'containers').click();
  await addLine(page, 'containers', ['TCLU1', '', '', '10', '100', '2']);
  await addLine(page, 'containers', ['TCLU2', '', '', '5', '50.25', '1']);
  await part(page, 'freight').click();
  await expect(field(page, 'costs')).toHaveCount(0);
  await addCharge(page, 'charges', 0, 'HDL', { rate: '1000' });
  await save(page);
  await expect(shown(page).getByRole('heading', { name: /^HBL-\d{5}$/ })).toBeVisible();
  await expect(shown(page).getByTestId('bl-sums')).toContainText('100.00 CAD');
  await part(page, 'booking').click();
  await expect(field(page, 'shipper')).toHaveValue('Delta');
  await expect(shown(page).getByTestId('cargo-sums')).toContainText('150.25');
});

test('what is wrong in another tab is marked there and opened', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.customs', 'Must be filled in');
  await choose(page, 'bl.dates', 'Cannot be saved');
  await field(page, 'number').fill(uniqueNumber());
  await field(page, 'customer').fill('Delta');
  await part(page, 'containers').click();
  await shown(page).getByTestId('action-submit').click();
  // The fields that an option asks for stand in the first tab.
  for (const name of ['consignee', 'discharge', 'commodity']) await expect(field(page, name), name).toHaveAccessibleDescription('Required');
  await expect(part(page, 'booking')).toContainText('Something here must be corrected');

  for (const name of ['consignee', 'discharge', 'commodity']) await field(page, name).fill('Echo');
  await part(page, 'containers').click();
  await addLine(page, 'containers', ['TCLU1', '', '', 'many', '100', '2']);
  await part(page, 'marks').click();
  await shown(page).getByTestId('action-submit').click();
  await expect(field(page, 'containers')).toContainText('Line 1, Packages:');
  await shown(page).getByTestId('action-remove-containers').click();

  // Only the backend knows how far a day may be.
  await part(page, 'booking').click();
  await field(page, 'departure').fill('01/01/2020');
  await part(page, 'freight').click();
  await save(page);
  await expect(field(page, 'departure')).toHaveAccessibleDescription('This day is more than 180 days from today.');
});

test('without the choices of the company there is no form, and nothing can be saved', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  const refuse = (route: Route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"status":500,"code":"unexpected","message":"No","detail":"No","fields":[]}' });
  await page.route('**/options/choices*', refuse);
  await openScreen(page, 'ACC_OPR_DBL', 'ACC');
  await shown(page).getByTestId('action-new').click();
  // The list has a page like that too.
  await expect(page.getByTestId('tab-ACC_OPR_DBL_new')).toHaveAttribute('aria-selected', 'true');
  await expect(shown(page).getByTestId('read-failed')).toBeVisible();
  await expect(shown(page).getByTestId('action-submit')).toHaveCount(0);
  await page.unroute('**/options/choices*', refuse);
  await shown(page).getByTestId('action-retry').click();
  await expect(field(page, 'customer')).toBeVisible();
});

/** In a company where no other test saves bills, because they are counted. What is broken is broken by the screen itself; the backend is the real one. */
test('a gate that is broken saves nothing, and one that works saves one', async ({ page }) => {
  await start(page, 'globex');
  const sent: string[] = [];
  page.on('request', (request) => { if (['POST', 'PUT', 'DELETE'].includes(request.method()) && request.url().includes('/demo-bls')) sent.push(request.headers()['seen-choices'] ?? 'none'); });
  await shown(page).getByTestId('action-options').click();
  const count = shown(page).getByTestId('bl-count');
  const onlyNumber = /^Bills in the database: [\d,]+\.$/;
  await expect(count).toHaveText(onlyNumber);
  const bills = Number((await count.innerText()).replace(/\D/g, ''));
  const says = (now: number, before: number, result: string) => expect(count)
    .toHaveText(`Bills in the database: ${now.toLocaleString('en')}. Before this try: ${before.toLocaleString('en')}. ${result}`);
  const past = shown(page).getByTestId('past-answer');

  for (const fault of ['settings', 'option', 'charges']) {
    await shown(page).getByTestId(`break-${fault}`).click();
    await expect(count, 'nothing of a try before').toHaveText(onlyNumber);
    for (let time = 0; time < 2; time++) {
      await expect(shown(page).getByTestId('read-failed'), fault).toBeVisible();
      for (const gone of ['action-submit', 'field-customer', 'part-freight']) await expect(shown(page).getByTestId(gone), `${gone}, ${fault}`).toHaveCount(0);
      if (time === 0) await shown(page).getByTestId('action-retry').click();
    }
  }
  expect(sent).toEqual([]);
  await shown(page).getByTestId('action-save-past').click();
  await expect(past).toContainText('409Nothing was saved: the settings of this screen were not loaded.');
  await says(bills, bills, 'Nothing was saved.');
  expect(sent).toEqual(['none']);

  await shown(page).getByTestId('break-old').click();
  await expect(count).toHaveText(onlyNumber);
  await expect(past).toHaveCount(0);
  const number = uniqueNumber();
  const fill = async (packages: string) => { for (const [name, text] of Object.entries({ number, customer: 'Delta', packages })) await field(page, name).fill(text); };
  await fill('1500');
  await save(page);
  await expect(shown(page).getByText('The settings of your company changed while this was open.')).toBeVisible();
  await says(bills, bills, 'Nothing was saved.');

  await shown(page).getByTestId('break-none').click();
  await expect(field(page, 'customer')).toHaveValue('');
  await fill('3');
  await save(page);
  await expect(shown(page).getByRole('heading', { name: number })).toBeVisible();
  await says(bills + 1, bills, 'A bill was added.');

  // A stored one is asked by which settings it was drawn too, and takes the new ones without losing what was typed.
  await shown(page).getByTestId('break-old').click();
  await expect(field(page, 'agent')).toHaveValue('');
  await field(page, 'agent').fill('Foxtrot');
  await save(page);
  await says(bills + 1, bills + 1, 'Nothing was saved.');
  // Nor is it deleted by such a screen, which might have had to warn.
  const remove = async () => { await shown(page).getByTestId('action-delete').click(); await page.getByRole('alertdialog').getByTestId('action-confirm').click(); };
  await remove();
  await expect(shown(page).getByText('The settings of your company changed while this was open.')).toBeVisible();
  await shown(page).getByTestId('action-load-settings').click();
  await expect(shown(page).getByText('The new settings of your company are loaded')).toBeVisible();
  await save(page);
  await says(bills + 1, bills + 1, 'The bill was changed, and none was added.');
  await expect(field(page, 'agent')).toHaveValue('Foxtrot');
  await remove();
  await expect(page.getByRole('tab', { name: number })).toHaveCount(0);
});

/** The change is in the database by then, and the number of bills does not show it. */
test('a save whose answer is lost is not said to have saved nothing', async ({ page }) => {
  await start(page);
  const number = uniqueNumber();
  for (const [name, text] of Object.entries({ number, customer: 'Delta' })) await field(page, name).fill(text);
  await save(page);
  await expect(shown(page).getByRole('heading', { name: number })).toBeVisible();
  await shown(page).getByTestId('action-options').click();
  await expect(shown(page).getByTestId('bl-count')).toContainText('Bills in the database');
  await page.route('**/api/demo-bls/*', async (route) => { if (route.request().method() !== 'PUT') return route.fallback(); await route.fetch(); await route.abort(); });
  await field(page, 'customer').fill('Golf');
  await save(page);
  await expect(shown(page).getByTestId('bl-count')).toContainText('There was no clear answer, so it may have been saved.');
  await expect(shown(page).getByTestId('bl-count')).not.toContainText('Nothing was saved');
});

test('the demo of a broken gate fits a narrow window', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await shown(page).getByTestId('action-save-past').click();
  await expect(shown(page).getByTestId('past-answer')).toBeVisible();
  await expectToFit(page, 'bill of lading, broken gate');
});

test('options fill, lock, limit and offer while somebody types', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await field(page, 'customer').fill('Delta');
  await choose(page, 'bl.parties', 'When empty, the customer and the consignee');
  // What is there already counts as soon as the option comes in, and follows its source until somebody types something else.
  await expect(field(page, 'shipper')).toHaveValue('Delta');
  await field(page, 'customer').fill('Golf');
  await expect(field(page, 'shipper')).toHaveValue('Golf');
  await field(page, 'shipper').fill('Foxtrot');
  await field(page, 'customer').fill('Hotel');
  await expect(field(page, 'shipper')).toHaveValue('Foxtrot');
  // What was typed stays also where the customer reads the same for a moment.
  await field(page, 'shipper').fill('Hotel');
  await field(page, 'customer').fill('Hotel Lines');
  await expect(field(page, 'shipper')).toHaveValue('Hotel');
  await field(page, 'customer').fill('Hotel');
  await field(page, 'consignee').fill('Echo');
  await expect(field(page, 'notifyParty')).toHaveValue('Echo');

  await choose(page, 'bl.parties', 'The shipper is always the customer');
  await expect(field(page, 'shipper')).toHaveValue('Hotel');
  await expect(field(page, 'shipper')).toBeDisabled();

  await expect(field(page, 'kind')).toContainText('Original');
  await choose(page, 'bl.kind', 'No originals');
  await expect(field(page, 'kind')).toContainText('Sea waybill');
  await field(page, 'kind').click();
  await expect(page.getByRole('option')).toHaveText(['Surrendered', 'Sea waybill']);
  await page.keyboard.press('Escape');

  await field(page, 'number').fill(uniqueNumber());
  await field(page, 'packages').fill('1001');
  await shown(page).getByTestId('action-submit').click();
  await expect(field(page, 'packages')).toHaveAccessibleDescription('Must be at most 1,000.');
  await field(page, 'packages').fill('1000');
  await save(page);
  await expect(shown(page).getByTestId('action-new')).toBeVisible();
});

test('what is hidden is not saved as it was typed, and does not stop the save', async ({ page }) => {
  await start(page);
  await field(page, 'number').fill(uniqueNumber());
  await field(page, 'customer').fill('Delta');
  await field(page, 'weightKg').fill('heavy');
  await part(page, 'marks').click();
  await field(page, 'marks').fill('1/10');
  await part(page, 'freight').click();
  await addCharge(page, 'costs', 0, 'OFR', { rate: 'much' });
  await shown(page).getByTestId('action-submit').click();
  await expect(field(page, 'costs')).toContainText('Line 1, Rate:');

  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.totals', 'Added up from the containers');
  await choose(page, 'bl.parts', 'Without marks, costs and profit');
  await save(page);
  await expect(shown(page).getByTestId('action-delete')).toBeVisible();
  await choose(page, 'bl.parts', 'All');
  await part(page, 'marks').click();
  await expect(field(page, 'marks')).toHaveValue('');
});

test('a limit on a sum is said above the tabs, and a column that comes back shows what will be saved', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.totals', 'Added up from the containers');
  await choose(page, 'bl.tax', 'VAT, by the percentage of each charge');
  await field(page, 'customer').fill('Delta');
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'HDL', { rate: '1000' });
  await choose(page, 'bl.tax', 'No tax');
  await shown(page).getByTestId('action-submit').click();
  await expect(field(page, 'number')).toHaveAccessibleDescription('Required');
  await choose(page, 'bl.tax', 'VAT, by the percentage of each charge');
  await field(page, 'number').fill(uniqueNumber());
  await part(page, 'containers').click();
  await addLine(page, 'containers', ['TCLU1', '', '', '1200', '100', '2']);
  await save(page);
  // The box of the sum is hidden, so no tab is opened or marked for it.
  await expect(shown(page).getByText('Packages: ')).toBeVisible();
  await expect(part(page, 'containers')).toHaveAttribute('aria-selected', 'true');
  await expect(part(page, 'booking')).not.toContainText('Something here must be corrected');
  await shown(page).getByTestId('action-remove-containers').click();
  await save(page);
  await part(page, 'freight').click();
  await expect(shown(page).getByTestId('bl-sums')).toContainText('100.00 CAD');
});

test('one that was just saved is asked for again when it is opened', async ({ page }) => {
  await start(page);
  const number = uniqueNumber();
  await field(page, 'number').fill(number);
  await field(page, 'customer').fill('Delta');
  await save(page);
  const tab = page.getByRole('tab', { name: number });
  await tab.click({ button: 'right' });
  await page.getByTestId('action-close').click();
  await expect(tab).toHaveCount(0);
  await openScreen(page, 'ACC_OPR_DBL', 'ACC');
  const asked = page.waitForRequest((request) => request.method() === 'GET' && /\/demo-bls\/\d+$/.test(request.url()));
  await openRow(page, number);
  await asked;
  await expect(field(page, 'customer')).toHaveValue('Delta');
});

test('a save that ends after the user went to another tab leaves them there', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.next', 'Back to the list');
  const number = uniqueNumber();
  await field(page, 'number').fill(number);
  await field(page, 'customer').fill('Delta');
  let answer = () => {};
  const gone = new Promise<void>((resolve) => { answer = resolve; });
  await page.route('**/demo-bls', async (route) => { if (route.request().method() === 'POST') await gone; await route.continue(); });
  await save(page);
  await openScreen(page, 'ACC_OPR_DFM', 'ACC');
  answer();
  await expect(page.getByText(`${number} was saved.`)).toBeVisible();
  await expect(page.getByTestId('tab-ACC_OPR_DFM')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: number })).toHaveAttribute('aria-selected', 'false');
});

test('a save is refused when the settings changed meanwhile, and goes on with the new ones', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  // As if the company had VAT when the form was opened, and none by the time it is saved.
  const older = async (route: Route) => {
    const response = await route.fetch();
    const body = await response.json() as { data: Record<string, string> };
    await route.fulfill({ response, json: { ...body, data: { ...body.data, 'bl.tax': 'VAT' } } });
  };
  await page.route('**/options/choices*', older);
  await openScreen(page, 'ACC_OPR_DBL', 'ACC');
  await shown(page).getByTestId('action-new').click();
  const number = uniqueNumber();
  await field(page, 'number').fill(number);
  await field(page, 'customer').fill('Delta');
  await page.unroute('**/options/choices*', older);
  await save(page);
  await shown(page).getByTestId('action-load-settings').click();
  await expect(shown(page).getByText('The new settings of your company are loaded')).toBeVisible();
  await expect(field(page, 'number')).toHaveValue(number);
  await save(page);
  await expect(shown(page).getByRole('heading', { name: number })).toBeVisible();
});

test('options decide about deleting, and about what comes after a save', async ({ page }) => {
  await start(page);
  await shown(page).getByTestId('action-options').click();
  await choose(page, 'bl.delete', 'With a warning');
  await choose(page, 'bl.next', 'Start a new one');
  const first = uniqueNumber();
  await field(page, 'number').fill(first);
  await field(page, 'customer').fill('Delta');
  await save(page);
  await expect(page.getByText(`${first} was saved.`)).toBeVisible();
  await expect(shown(page).getByRole('heading', { name: 'New bill of lading' })).toBeVisible();
  await expect(field(page, 'customer')).toHaveValue('');

  await choose(page, 'bl.next', 'Stay on it');
  const number = uniqueNumber();
  await field(page, 'number').fill(number);
  await field(page, 'customer').fill('Golf');
  await save(page);
  await expect(shown(page).getByRole('heading', { name: number })).toBeVisible();
  await shown(page).getByTestId('action-delete').click();
  await expect(page.getByRole('alertdialog')).toContainText('The carrier may have it already.');
  await page.getByRole('alertdialog').getByTestId('action-confirm').click();
  await expect(page.getByRole('tab', { name: number })).toHaveCount(0);
});

test('a charge fills in its line, and its amounts come with the save and stay', async ({ page }) => {
  await startFreight(page, { weightKg: '2500', volumeCbm: '1.5' });
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'OFR');
  await shows(page, 'charges', 0, { name: 'Ocean freight', party: 'Delta', unit: 'R/T', containerType: '', term: 'P', rate: '1,450', quantity: '2.5', amount: '' });
  await addCharge(page, 'costs', 0, 'DOC', { party: 'Blue Line' });
  await shows(page, 'costs', 0, { name: 'Documents', party: 'Blue Line', unit: 'BL', rate: '25', quantity: '1' });
  await save(page);
  await shows(page, 'charges', 0, { amount: '3,625.00' });
  await expect(sums(page)).toContainText('3,600.00 CAD');

  // What was worked out is no longer right, until the next save.
  await typeInto(page, 'charges', 0, { rate: '1000' });
  await shows(page, 'charges', 0, { rate: '1,000', amount: '' });
  await save(page);
  await shows(page, 'charges', 0, { amount: '2,500.00' });

  await page.reload();
  await part(page, 'freight').click();
  await shows(page, 'charges', 0, { code: 'OFR', name: 'Ocean freight', party: 'Delta', unit: 'R/T', term: 'P', rate: '1,000', quantity: '2.5', amount: '2,500.00' });
  await shows(page, 'costs', 0, { code: 'DOC', party: 'Blue Line', amount: '25.00' });
});

test('prepaid is for the customer and collect for the agent, but a party that was typed stays', async ({ page }) => {
  await startFreight(page);
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'DOC', { term: 'C' });
  await shows(page, 'charges', 0, { term: 'C', party: 'Foxtrot' });
  await typeInto(page, 'charges', 0, { term: 'P' });
  await shows(page, 'charges', 0, { term: 'P', party: 'Delta' });
  await typeInto(page, 'charges', 0, { party: 'Golf', term: 'C' });
  await shows(page, 'charges', 0, { term: 'C', party: 'Golf' });
});

test('a line by container takes the type of which some are left, and how many', async ({ page }) => {
  await startFreight(page);
  await choose(page, 'bl.containers-charged', 'Cannot be saved');
  await part(page, 'containers').click();
  for (const [at, type] of ['40HC', '20GP', '40HC'].entries()) await addLine(page, 'containers', [`TCLU${at}`, type, '', '1', '100', '2']);
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'OFR');
  await shows(page, 'charges', 0, { unit: 'CNTR', containerType: '40HC', quantity: '2' });
  await typeInto(page, 'charges', 0, { quantity: '1' });
  await addCharge(page, 'charges', 1, 'OFR');
  await shows(page, 'charges', 1, { containerType: '40HC', quantity: '1' });
  await typeInto(page, 'charges', 1, { containerType: '20GP' });
  await shows(page, 'charges', 1, { containerType: '20GP', quantity: '1' });
  // Another charge has all of them for itself.
  await addCharge(page, 'charges', 2, 'THC');
  await shows(page, 'charges', 2, { containerType: '40HC', quantity: '2' });

  await typeInto(page, 'charges', 2, { quantity: '3' });
  await save(page);
  await expect(field(page, 'charges')).toContainText('Line 3, Vol.: Account receivable, line 3: too many 40HC for Terminal handling. The bill of lading has 2.');
  await typeInto(page, 'charges', 2, { quantity: '1.5' });
  await save(page);
  await expect(field(page, 'charges')).toContainText('Line 3, Vol.: By this unit, only whole numbers.');
  await typeInto(page, 'charges', 2, { quantity: '2' });
  await save(page);
  await shows(page, 'charges', 2, { amount: '360.00' });
});

test('ticked lines are copied to the agent, and back to both local tables', async ({ page }) => {
  await startFreight(page);
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'HDL', { rate: '100' });
  await addCharge(page, 'charges', 1, 'DOC');
  await addCharge(page, 'costs', 0, 'OFR', { rate: '30', quantity: '2', party: 'Blue Line' });
  await press(page, 'charges', 'copyToAgent');
  await expect(page.getByText('Tick the lines to copy first.')).toBeVisible();
  await tick(page, 'charges', 0);
  await tick(page, 'charges', 1);
  await press(page, 'charges', 'copyToAgent');
  await expect(page.getByText('1 line was added. Debit/Credit does not have these charges, so they were left out: DOC.')).toBeVisible();
  await shows(page, 'agentCharges', 0, { code: 'HDL', party: 'Foxtrot', side: 'Debit', rate: '100', quantity: '1', amount: '' });
  await tick(page, 'costs', 0);
  await press(page, 'costs', 'copyToAgent');
  await shows(page, 'agentCharges', 1, { code: 'OFR', party: 'Foxtrot', side: 'Credit', rate: '30', quantity: '2' });

  await tick(page, 'agentCharges', 0);
  await tick(page, 'agentCharges', 1);
  await press(page, 'agentCharges', 'copyToLocal');
  await expect(page.getByText('2 lines were added.')).toBeVisible();
  // What we owe the agent is charged to the customer, and what the agent owes is paid by us.
  await shows(page, 'charges', 2, { code: 'OFR', party: 'Delta', rate: '30', quantity: '2' });
  await shows(page, 'costs', 1, { code: 'HDL', party: 'Blue Line', rate: '100', quantity: '1' });
  await save(page);
  await shows(page, 'agentCharges', 0, { amount: '100.00' });
  // 205 charged, 40 from the agent, 160 to pay.
  for (const sum of ['205.00 CAD', '40.00 CAD', '160.00 CAD', '85.00 CAD']) await expect(sums(page)).toContainText(sum);
});

test('the usual charges are added once, and for another party once more', async ({ page }) => {
  await startFreight(page, { weightKg: '1000', volumeCbm: '2', consignee: 'Echo' });
  await part(page, 'freight').click();
  await press(page, 'charges', 'usual');
  await expect(page.getByText('4 lines were added.')).toBeVisible();
  for (const [line, code] of ['OFR', 'THC', 'DOC', 'HDL'].entries()) await shows(page, 'charges', line, { code, party: 'Delta' });
  await press(page, 'charges', 'usual');
  await expect(page.getByText('Nothing to add: these charges are there already.')).toBeVisible();
  await press(page, 'charges', 'height');
  await expect(cell(page, 'charges', 4, 'code')).toHaveCount(0);
  await press(page, 'charges', 'usualFor');
  await page.getByTestId('action-charges-usualFor-consignee').click();
  await shows(page, 'charges', 7, { code: 'HDL', party: 'Echo' });
  await press(page, 'costs', 'usualFor');
  await page.getByTestId('action-costs-usualFor-carrier').click();
  await expect(page.getByText('“Carrier” is not filled in on this bill.')).toBeVisible();
  await save(page);
  await shows(page, 'charges', 7, { amount: '75.00' });
});

test('with any currency each line is converted by its own exchange rate', async ({ page }) => {
  await startFreight(page);
  await part(page, 'freight').click();
  await expect(cell(page, 'charges', 0, 'currency')).toHaveCount(0);
  await choose(page, 'bl.currencies', 'Any, with an exchange rate');
  await addCharge(page, 'charges', 0, 'HDL', { currency: 'USD' });
  await save(page);
  await expect(field(page, 'charges')).toContainText('Line 1, Ex. rate:');
  await expect(field(page, 'charges')).toContainText('Line 1, Ex. date:');
  await typeInto(page, 'charges', 0, { exchangeRate: '1.35', exchangeDay: '02/01/2027' });
  // A new line is in the currency of the one above it.
  await addCharge(page, 'charges', 1, 'DOC');
  await shows(page, 'charges', 1, { currency: 'USD', exchangeRate: '1.35', exchangeDay: '02/01/2027' });
  await typeInto(page, 'charges', 1, { currency: 'CAD' });
  await save(page);
  await shows(page, 'charges', 0, { currency: 'USD', amount: '75.00', exchangeDay: '02/01/2027', localAmount: '101.25' });
  await shows(page, 'charges', 1, { currency: 'CAD', amount: '45.00', exchangeRate: '1', exchangeDay: '', localAmount: '45.00' });
  await expect(sums(page)).toContainText('146.25 CAD');
});

test('a saved line that gets another currency is asked for its rate and day', async ({ page }) => {
  await startFreight(page);
  await choose(page, 'bl.currencies', 'Any, with an exchange rate');
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'DOC', { currency: 'CAD' });
  await save(page);
  await shows(page, 'charges', 0, { currency: 'CAD', exchangeRate: '1', localAmount: '45.00' });
  // That 1 was the rate of the company's own currency, and would make 45 CAD of 45 USD.
  await typeInto(page, 'charges', 0, { currency: 'USD' });
  await shows(page, 'charges', 0, { currency: 'USD', exchangeRate: '', exchangeDay: '', localAmount: '' });
  await save(page);
  for (const missing of ['Ex. rate', 'Ex. date']) await expect(field(page, 'charges')).toContainText(`Line 1, ${missing}:`);
  await typeInto(page, 'charges', 0, { exchangeRate: '1.35', exchangeDay: '02/01/2027' });
  await save(page);
  await shows(page, 'charges', 0, { currency: 'USD', exchangeRate: '1.35', localAmount: '60.75' });
});

test('a code that was typed in full is kept when the cell is left by a click', async ({ page }) => {
  await startFreight(page);
  await choose(page, 'bl.currencies', 'Any, with an exchange rate');
  await part(page, 'freight').click();
  await shown(page).getByTestId('action-add-charges').click();
  await page.keyboard.type('doc');
  await cell(page, 'charges', 0, 'party').click();
  await shows(page, 'charges', 0, { code: 'DOC', name: 'Documents', rate: '45' });
  await cell(page, 'charges', 0, 'currency').click();
  await page.keyboard.type('usd');
  await sums(page).click();
  await shows(page, 'charges', 0, { currency: 'USD' });
});

test('a rate that is dragged down is copied', async ({ page }) => {
  await startFreight(page);
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'HDL', { rate: '1450' });
  for (const line of [1, 2]) await addCharge(page, 'charges', line, 'DOC');
  await cell(page, 'charges', 0, 'rate').click();
  await field(page, 'charges').locator('.gn-range-handle').hover();
  await page.mouse.down();
  await cell(page, 'charges', 2, 'rate').hover();
  await page.mouse.up();
  for (const line of [1, 2]) await shows(page, 'charges', line, { code: 'DOC', rate: '1,450' });
  await save(page);
  for (const line of [0, 1, 2]) await shows(page, 'charges', line, { rate: '1,450', amount: '1,450.00' });
});

test('a fee has a button only where its option shows one', async ({ page }) => {
  await startFreight(page);
  await part(page, 'containers').click();
  for (const [at, type] of ['40HC', '20GP', '40HC'].entries()) await addLine(page, 'containers', [`TCLU${at}`, type, '', '1', '100', '2']);
  await part(page, 'freight').click();
  await expect(shown(page).getByTestId('action-charges-truckFee')).toHaveCount(0);
  await press(page, 'costs', 'truckFee');
  await shows(page, 'costs', 0, { code: 'CTF', containerType: '40HC', quantity: '2' });
  await shows(page, 'costs', 1, { code: 'CTF', containerType: '20GP', quantity: '1' });
  await press(page, 'costs', 'truckFee');
  await expect(page.getByText('Nothing to add: these charges are there already.')).toBeVisible();

  await choose(page, 'bl.fees', 'Port fee');
  await expect(shown(page).getByTestId('action-costs-truckFee')).toHaveCount(0);
  await expect(shown(page).getByTestId('action-costs-portFee')).toBeVisible();
  await choose(page, 'bl.fees', 'None');
  for (const table of ['charges', 'costs']) await expect(shown(page).getByTestId(`action-${table}-portFee`), table).toHaveCount(0);
});

test('a line that comes to nothing asks before it is saved', async ({ page }) => {
  await startFreight(page);
  await choose(page, 'bl.zero-lines', 'Asks before saving');
  await part(page, 'freight').click();
  await addCharge(page, 'charges', 0, 'DOC');
  await addCharge(page, 'charges', 1, 'HDL', { rate: '0' });
  await save(page);
  const question = page.getByRole('alertdialog').filter({ hasText: 'Save anyway?' });
  await expect(question).toContainText('Account receivable, line 2: Handling comes to nothing.');
  await question.getByTestId('action-cancel').click();
  await expect(shown(page).getByTestId('action-delete')).toHaveCount(0);
  await save(page);
  await question.getByTestId('action-confirm').click();
  await expect(shown(page).getByTestId('action-delete')).toBeVisible();
  await shows(page, 'charges', 1, { amount: '0.00' });
});

test('every tab of a bill of lading fits a narrow window', async ({ page }) => {
  await start(page);
  for (const key of ['containers', 'marks', 'freight']) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await part(page, key).click();
    await expectToFit(page, `bill of lading, ${key}`);
  }
});
