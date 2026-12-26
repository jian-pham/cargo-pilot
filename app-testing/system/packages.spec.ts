import { expect, type Page, test } from '@playwright/test';
import { call, cell, cellEditor, confirmSave, expectChosen, open, openRow, panel, row, saveTable, typeInto, uniqueCode } from './session';

/** The catalog sells a program only once it is built, so the real one may not have these yet. */
async function needPrograms(page: Page, ...codes: string[]) {
  const sold = (await call(page, 'get', '/programs')).filter((program: { sold: boolean }) => program.sold).map((program: { code: string }) => program.code);
  test.skip(codes.some((code) => !sold.includes(code)), `not all of ${codes} are sold`);
}
type Kept = { id: number; code: string; name: string; maxUsers: number; programs: string[]; version: number };
const make = async (page: Page, code: string, programs: string[]): Promise<Kept> => call(page, 'post', '/packages', { code, name: 'Starter', maxUsers: 10, programs });
const kept = async (page: Page, q: string) => ((await call(page, 'get', `/packages?q=${q}`)) as Kept[]).map(({ code, name, maxUsers, programs }) => [code, name, maxUsers, programs]);
/** A company that has the package today. */
const sell = (page: Page, packageCode: string) => call(page, 'post', '/tenants', {
  code: uniqueCode('t'), name: 'Initech', customerCode: 'DEMO', country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en',
  packageCode, startsOn: '2026-01-01', endsOn: null,
  connection: { host: 'postgres', port: 5432, databaseName: uniqueCode('d'), username: uniqueCode('u'), password: 'p', poolSize: 5 },
});
/** The tests of programs give it another name for a moment, and it may be then that a page here is loaded. */
const PARTNERS = /^Trade partners( 2)?$/;
const save = (page: Page) => page.getByTestId('action-table-save');
const question = (page: Page) => page.getByRole('alertdialog');
const tip = (page: Page) => page.locator('.gn-tooltip-error');
/** The list with these packages. The programs and their names come in calls of their own, and until then their cells are only read. */
async function find(page: Page, q: string) {
  const programs = Promise.all([page.waitForResponse(/\/api\/system\/programs$/), page.waitForResponse(/\/api\/system\/menu$/)]);
  await page.goto(`/system/en/packages?q=${q}`);
  for (const answer of await programs) await answer.finished();
}
/** Checks or unchecks programs in the cell, and closes it. */
async function toggle(page: Page, code: string, ...names: (string | RegExp)[]) {
  await cell(page, code, 'programs').dblclick();
  for (const name of names) await page.getByRole('option', { name, exact: true }).click();
  await page.keyboard.press('Enter');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
}

test('menu AC-33 packages are added and changed in the cells, and saved together', async ({ page }) => {
  await needPrograms(page, 'MDM_CMP_PTN', 'MDM_LOC_LCN');
  await open(page, '/system/en/packages');
  const prefix = uniqueCode('P').toUpperCase();
  await make(page, `${prefix}1`, ['MDM_CMP_PTN']);
  await find(page, prefix);
  await toggle(page, `${prefix}1`, PARTNERS, 'Locations');
  await expect(cell(page, `${prefix}1`, 'programs')).toHaveText('Locations');
  // Chosen again as they were, nothing waits.
  await toggle(page, `${prefix}1`, PARTNERS, 'Locations');
  await expect(save(page)).toBeDisabled();
  await toggle(page, `${prefix}1`, 'Locations');
  await typeInto(page, `${prefix}1`, 'maxUsers', '12');

  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  await page.keyboard.type(`${prefix}2`.toLowerCase());
  await page.keyboard.press('Tab');
  await page.keyboard.type('Second');
  await page.keyboard.press('Tab');
  // Letters are no number.
  await page.keyboard.type('x3');
  await page.keyboard.press('Enter');
  await toggle(page, 'new-1', 'Locations');
  await expect(row(page, 'new-1')).toContainText('Second3Locations');

  let calls = 0;
  page.on('request', (request) => { if (request.method() !== 'GET' && request.url().includes('/packages')) calls++; });
  await save(page).click();
  // Nobody has them yet, so the usual question.
  await expect(question(page)).toContainText('2 rows will be saved.');
  await confirmSave(page);
  await expect(page.getByText('2 rows saved.')).toBeVisible();
  await expect(row(page, `${prefix}2`)).toContainText('Second3Locations');
  expect(calls).toBe(1);
  expect(await kept(page, prefix)).toEqual([[`${prefix}1`, 'Starter', 12, ['MDM_CMP_PTN', 'MDM_LOC_LCN']], [`${prefix}2`, 'Second', 3, ['MDM_LOC_LCN']]]);

  // The record is only read.
  await openRow(page, `${prefix}2`);
  await expect(panel(page).getByTestId('action-edit')).toHaveCount(0);
  // menu AC-33: its programs are in a tab of their own, as the tree of the menu.
  await panel(page).getByTestId('view-programs').click();
  const line = (key: string) => panel(page).locator(`.gn-pane-center [data-row-id="${key}"]`);
  for (const key of ['AREA:MDM', 'GROUP:MDM_LOC', 'MDM_LOC_LCN']) await expect(line(key)).toBeVisible();
  await expect(line('GROUP:MDM_CMP')).toHaveCount(0);
  await panel(page).getByTestId('fold-MDM_LOC').click();
  await expect(line('MDM_LOC_LCN')).toHaveCount(0);
});

test('a wrong package is marked at its cell, and nothing is saved', async ({ page }) => {
  await open(page, '/system/en/packages');
  const code = uniqueCode('W').toUpperCase();
  await make(page, code, []);
  await find(page, code);
  await cell(page, code, 'maxUsers').click();
  await page.keyboard.press('Delete');
  await save(page).click();
  await expect(tip(page)).toHaveText('Most users is required');
  await page.keyboard.type('0');
  await page.keyboard.press('Enter');
  await save(page).click();
  await expect(tip(page)).toHaveText('Must be greater than zero.');
  await page.keyboard.type('7');
  await page.keyboard.press('Enter');
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  await page.keyboard.type('BASIC');
  await page.keyboard.press('Enter');
  await typeInto(page, 'new-1', 'name', 'Twice');
  await typeInto(page, 'new-1', 'maxUsers', '1');
  await save(page).click();
  await confirmSave(page);
  await expect(tip(page)).toHaveText(/lready/);
  expect(await kept(page, code)).toEqual([[code, 'Starter', 10, []]]);
});

test('programs are copied from one package to others', async ({ page, context }) => {
  await needPrograms(page, 'MDM_CMP_PTN', 'MDM_LOC_LCN');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/system/en/packages');
  const prefix = uniqueCode('V').toUpperCase();
  await make(page, `${prefix}1`, ['MDM_CMP_PTN', 'MDM_LOC_LCN']);
  await make(page, `${prefix}2`, []);
  await find(page, prefix);
  await cell(page, `${prefix}1`, 'programs').click();
  await page.keyboard.press('Control+c');
  await cell(page, `${prefix}2`, 'programs').click();
  await page.keyboard.press('Control+v');
  await expect(cell(page, `${prefix}2`, 'programs')).toHaveText(/^Trade partners( 2)?, Locations$/);
  await saveTable(page);
  expect((await kept(page, prefix)).map(([, , , programs]) => programs)).toEqual([['MDM_CMP_PTN', 'MDM_LOC_LCN'], ['MDM_CMP_PTN', 'MDM_LOC_LCN']]);
});

test('saving a package in use says whom it reaches, and what they lose', async ({ page }) => {
  await needPrograms(page, 'MDM_CMP_PTN', 'MDM_LOC_LCN');
  await open(page, '/system/en/packages');
  const prefix = uniqueCode('U').toUpperCase();
  for (const n of [1, 2]) {
    await make(page, `${prefix}${n}`, ['MDM_CMP_PTN', 'MDM_LOC_LCN']);
    await sell(page, `${prefix}${n}`);
  }
  const programs = async () => (await kept(page, prefix)).map(([, , , codes]) => codes);
  await find(page, prefix);
  await typeInto(page, `${prefix}1`, 'maxUsers', '20');
  await save(page).click();
  await expect(question(page)).toContainText('1 tenant has what you changed.');
  await page.getByTestId('action-cancel').click();
  // Closing, it gives the keyboard back to the table, which would close an editor that is open already.
  await expect(question(page)).toHaveCount(0);

  await toggle(page, `${prefix}1`, 'Locations');
  await save(page).click();
  await expect(question(page)).toContainText('1 tenant loses the screens of: Locations.');
  await page.getByTestId('action-cancel').click();
  // Closing, it gives the keyboard back to the table, which would close an editor that is open already.
  await expect(question(page)).toHaveCount(0);
  await toggle(page, `${prefix}2`, PARTNERS);
  await save(page).click();
  await expect(question(page)).toContainText(new RegExp(`2 tenants lose the screens of: Locations \\(${prefix}1\\); Trade partners( 2)? \\(${prefix}2\\)\\.`));
  expect(await programs()).toEqual([['MDM_CMP_PTN', 'MDM_LOC_LCN'], ['MDM_CMP_PTN', 'MDM_LOC_LCN']]);
  await confirmSave(page);
  await expect(page.getByText('2 rows saved.')).toBeVisible();
  expect(await programs()).toEqual([['MDM_CMP_PTN'], ['MDM_LOC_LCN']]);
});

test('a row grows with its programs', async ({ page }) => {
  await needPrograms(page, 'MDM_CMP_PTN', 'MDM_LOC_LCN', 'SHIPMENT', 'FREIGHT', 'INVOICE');
  await open(page, '/system/en/packages');
  const code = uniqueCode('H').toUpperCase();
  await make(page, code, []);
  await find(page, code);
  const height = async () => (await cell(page, code, 'programs').boundingBox())!.height;
  const before = await height();
  await toggle(page, code, PARTNERS, 'Locations', 'Shipments', 'Freight', 'Invoices');
  await expect.poll(height).toBeGreaterThan(before);
});
