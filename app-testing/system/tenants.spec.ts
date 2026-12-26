import { expect, type Page, test } from '@playwright/test';
import { CODE_IN_USE, confirmSave, createDatabase, DB_HOST, DB_PASSWORD, open, openMenu, panel, rowEntry, uniqueCode } from './session';

const field = (page: Page, name: string) => page.getByTestId(`field-${name}`);
const row = (page: Page, id: string) => page.locator(`[data-row-id="${id}"]`).first();

/** Types in a list that is searched, and takes the entry with that text. */
async function choose(page: Page, name: string, text: string) {
  await field(page, name).fill(text);
  await page.getByRole('option', { name: text }).first().click();
}

async function fillConnection(page: Page, host: string, database: string) {
  await field(page, 'connection.host').fill(host);
  await field(page, 'connection.databaseName').fill(database);
  await field(page, 'connection.username').fill(database);
  await field(page, 'connection.password').fill(DB_PASSWORD);
}

/** Adds a tenant through the screen and ends with its panel open. */
async function addTenant(page: Page, host = DB_HOST) {
  const code = uniqueCode('t');
  await open(page, '/system/en/tenants/new');
  await choose(page, 'customerCode', 'Demo Logistics Group');
  await field(page, 'code').fill(code);
  await field(page, 'name').fill('Northwind Canada');
  await choose(page, 'country', 'Canada');
  await choose(page, 'currency', 'CAD');
  await choose(page, 'timeZone', 'America/Toronto');
  await fillConnection(page, host, `cargopilot_${code}`);
  await choose(page, 'packageCode', 'Basic');
  await field(page, 'startsOn').fill('01/01/2026');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page).toHaveURL(`/system/en/tenants?open=${code}`);
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
  await expect(panel(page)).toContainText('Northwind Canada');
  return code;
}

test('a new tenant is checked before it is sent', async ({ page }) => {
  await open(page, '/system/en/tenants/new');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required', { exact: true })).toHaveCount(12);
  await field(page, 'code').fill('Not Good');
  await field(page, 'startsOn').fill('10/01/2027');
  await field(page, 'endsOn').fill('09/01/2027');
  await field(page, 'connection.port').fill('70000');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Start with a letter a-z')).toBeVisible();
  await expect(page.getByText('The end is before the start.')).toBeVisible();
  await expect(page.getByText('Not valid.')).toBeVisible();
});

test('the time zones have the names of today', async ({ page }) => {
  await open(page, '/system/en/tenants/new');
  await choose(page, 'timeZone', 'Asia/Ho_Chi_Minh');
  await expect(field(page, 'timeZone')).toHaveValue('Asia/Ho_Chi_Minh');
});

test('a connection is tried without the rest of the form', async ({ page }) => {
  await open(page, '/system/en/tenants/new');
  await page.getByTestId('action-test').click();
  await expect(page.getByText('Required', { exact: true })).toHaveCount(4);
  const database = `cargopilot_${uniqueCode('x')}`;
  createDatabase(database);
  await fillConnection(page, 'bad.example', database);
  await page.getByTestId('action-test').click();
  await expect(page.getByText('No database server answers at this address.')).toBeVisible();
  await field(page, 'connection.host').fill(DB_HOST);
  await expect(page.getByText('No database server answers at this address.')).toBeHidden();
  await page.getByTestId('action-test').click();
  await expect(page.getByText('The connection works.')).toBeVisible();
});

test('a code in use is refused', async ({ page }) => {
  const code = await addTenant(page);
  await page.goto('/system/en/tenants/new');
  await choose(page, 'customerCode', 'Demo Logistics Group');
  await field(page, 'code').fill(code);
  await field(page, 'name').fill('Twice');
  await choose(page, 'country', 'Canada');
  await choose(page, 'currency', 'CAD');
  await choose(page, 'timeZone', 'America/Toronto');
  await fillConnection(page, DB_HOST, 'twice');
  await choose(page, 'packageCode', 'Basic');
  await field(page, 'startsOn').fill('01/01/2026');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText(CODE_IN_USE)).toBeVisible();
});

// AC-7
test('AC-7: a failed activation shows its reason, and works after the connection is changed', async ({ page }) => {
  createDatabase(`cargopilot_${await addTenant(page, 'bad.example')}`);
  await expect(page.getByTestId('action-first-administrator')).toHaveCount(0);
  await page.getByTestId('action-activate').click();
  await expect(page.getByText('The last activation failed: No database server answers at this address.')).toBeVisible();
  await expect(panel(page).getByText('Preparing')).toBeVisible();

  await page.getByTestId('view-connection').click();
  await page.getByTestId('action-change-connection').click();
  const form = page.getByTestId('form-connection');
  await expect(form.getByTestId('field-connection.host')).toHaveValue('bad.example');
  await expect(form.getByTestId('field-connection.password')).toHaveValue('');
  await form.getByTestId('field-connection.host').fill(DB_HOST);
  // What is typed survives a look at another part, and only one form is open at a time.
  await page.getByTestId('view-details').click();
  await expect(form).toBeHidden();
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await page.getByTestId('view-connection').click();
  await expect(form.getByTestId('field-connection.host')).toHaveValue(DB_HOST);
  await panel(page).getByTestId('action-submit').filter({ visible: true }).click();
  await expect(form.getByText('Required', { exact: true })).toBeVisible();
  await form.getByTestId('field-connection.password').fill(DB_PASSWORD);
  await panel(page).getByTestId('action-submit').filter({ visible: true }).click();
  await confirmSave(page);
  await expect(form).toBeHidden();
  await expect(page.getByText(`${DB_HOST}:5432`)).toBeVisible();

  await page.getByTestId('view-details').click();
  await page.getByTestId('action-activate').click();
  await expect(panel(page).getByText('Active', { exact: true })).toBeVisible();
  await expect(page.getByText('The last activation failed')).toBeHidden();
});

test('an active tenant gets its first administrator, and is suspended', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const code = await addTenant(page);
  createDatabase(`cargopilot_${code}`);
  await page.getByTestId('action-activate').click();
  await page.getByTestId('action-first-administrator').click();
  await field(page, 'loginId').fill('anna');
  await field(page, 'displayName').fill('Anna Smith');
  await field(page, 'email').fill('anna@northwind.example');
  await panel(page).getByTestId('action-submit').click();
  await expect(page.getByTestId('link')).toHaveValue(new RegExp(`/password#${code}\\.`));
  await expect(page.getByText('It works once, for 24 hours')).toBeVisible();
  await page.getByTestId('action-copy').click();
  await expect(page.getByTestId('action-copy')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.getByTestId('link').inputValue());
  await page.getByTestId('action-first-administrator').click();
  await expect(page.getByTestId('link')).toHaveCount(0);
  await page.getByTestId('action-cancel-edit').click();

  await page.getByTestId('action-suspend').click();
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Suspended')).toBeVisible();
  await expect(page.getByTestId('action-activate')).toBeVisible();
});

test('the name is changed, and a subscription follows another', async ({ page }) => {
  const code = await addTenant(page);
  await page.getByTestId('action-edit').click();
  await field(page, 'name').fill('Northwind Toronto');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await expect(panel(page)).toContainText('Northwind Toronto');
  await page.getByTestId('view-subscriptions').click();

  const form = page.getByTestId('form-subscription');
  await page.getByTestId('action-add-subscription').click();
  await choose(page, 'packageCode', 'Professional');
  await field(page, 'startsOn').fill('01/01/2026');
  await panel(page).getByTestId('action-submit').filter({ visible: true }).click();
  await confirmSave(page);
  await expect(form.getByText('The company already has a subscription on one of these days. An open-ended one is only closed by one that starts after it.')).toBeVisible();
  await field(page, 'startsOn').fill('01/01/2030');
  await panel(page).getByTestId('action-submit').filter({ visible: true }).click();
  await confirmSave(page);
  await expect(form).toBeHidden();
  await expect(panel(page).getByText('31/12/2029')).toBeVisible();
  await expect(panel(page).getByText('01/01/2030')).toBeVisible();

  await page.getByTestId('menu-tenants').click();
  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  await expect(row(page, code)).toContainText('Northwind Toronto');
  await expect(row(page, code)).toContainText('31/12/2029');
  await openMenu(page, row(page, code));
  await expect(page.getByRole('menuitem')).toHaveText(['Detail']);
  await rowEntry(page, 'detail').click();
  await panel(page).getByTestId('view-subscriptions').click();
  await expect(panel(page).getByText('31/12/2029')).toBeVisible();
  await panel(page).getByTestId('view-details').click();
  await panel(page).getByTestId('action-edit').click();
  await expect(panel(page).getByTestId('field-name')).toHaveValue('Northwind Toronto');
});

test('the list is filtered by state and by customer', async ({ page }) => {
  const code = await addTenant(page);
  await page.goto(`/system/en/tenants?customer=DEMO&q=${code}`);
  await expect(row(page, code)).toBeVisible();
  await page.getByTestId('filter-state').click();
  await page.getByRole('option', { name: 'Active', exact: true }).click();
  await expect(page).toHaveURL(`/system/en/tenants?q=${code}&state=ACTIVE&customer=DEMO`);
  await expect(page.getByText('No tenant matches.')).toBeVisible();
  await page.getByTestId('filter-state').click();
  await page.getByRole('option', { name: 'Preparing' }).click();
  await expect(row(page, code)).toBeVisible();
  await page.getByTestId('action-clear-customer').click();
  await expect(page).toHaveURL(`/system/en/tenants?q=${code}&state=PREPARING`);
  await expect(page.getByTestId('action-clear-customer')).toHaveCount(0);
});

test('a list wider than the window scrolls sideways, and not up and down too', async ({ page }) => {
  await open(page);
  const list = page.locator('.gn-scroller').first();
  await expect(list.locator('.gn-row').first()).toBeVisible();
  /** How far the list scrolls up and down, and whether it does sideways. */
  const scrolls = () => list.evaluate((box) => [box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth > 20]);
  for (const zoom of [1, 0.8, 1.25]) {
    await page.setViewportSize({ width: Math.round(560 * zoom), height: 900 });
    await page.evaluate((zoom) => { document.body.style.zoom = String(zoom); }, zoom);
    await expect.poll(async () => { const [down, sideways] = await scrolls(); return sideways && Number(down) <= 1; }).toBe(true);
  }
});
