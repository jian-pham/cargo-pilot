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
  await page.getByRole('option', { name: choice }).click();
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
  await addLine(page, 'charges', ['Ocean freight', '1000']);
  await addLine(page, 'costs', ['Carrier', '700']);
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
  await addLine(page, 'charges', ['Ocean freight', '1000', '10']);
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
  await expect(shown(page).getByTestId('read-failed')).toBeVisible();
  await expect(shown(page).getByTestId('action-submit')).toHaveCount(0);
  await page.unroute('**/options/choices*', refuse);
  await shown(page).getByTestId('action-retry').click();
  await expect(field(page, 'customer')).toBeVisible();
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
  await addLine(page, 'costs', ['Carrier', 'much']);
  await shown(page).getByTestId('action-submit').click();
  await expect(field(page, 'costs')).toContainText('Line 1, Amount:');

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
  await addLine(page, 'charges', ['Ocean freight', '1000', '10']);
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

test('every tab of a bill of lading fits a narrow window', async ({ page }) => {
  await start(page);
  for (const key of ['containers', 'marks', 'freight']) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await part(page, key).click();
    await expectToFit(page, `bill of lading, ${key}`);
  }
});
