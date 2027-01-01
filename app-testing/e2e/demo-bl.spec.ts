import { expect, type Page, type Route, test } from '@playwright/test';
import { expectToFit } from '../narrow';
import { confirmSave, openScreen, signIn } from './session';

/** The large screen of the option demo (02-design/demo-bill-of-lading.md). Choices are tried on the screen, so no company is changed. */
const shown = (page: Page) => page.locator('main [role=tabpanel]:not([hidden])').first();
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
  await choose(page, 'bl.parties', 'Are the customer and the consignee');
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
  await page.route('**/options/choices', refuse);
  await openScreen(page, 'ACC_OPR_DBL', 'ACC');
  await shown(page).getByTestId('action-new').click();
  await expect(shown(page).getByTestId('read-failed')).toBeVisible();
  await expect(shown(page).getByTestId('action-submit')).toHaveCount(0);
  await page.unroute('**/options/choices', refuse);
  await shown(page).getByTestId('action-retry').click();
  await expect(field(page, 'customer')).toBeVisible();
});

test('every tab of a bill of lading fits a narrow window', async ({ page }) => {
  await start(page);
  for (const key of ['containers', 'marks', 'freight']) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await part(page, key).click();
    await expectToFit(page, `bill of lading, ${key}`);
  }
});
