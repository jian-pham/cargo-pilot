import { expect, type Page, test } from '@playwright/test';
import { cell, cellEditor, open, openRow, panel, row as rowOf, typeInto, uniqueCode } from './session';

const saveTable = (page: Page) => page.getByTestId('action-table-save');
const refusals = (page: Page) => page.getByTestId('table-refusals').getByRole('listitem');
const tip = (page: Page) => page.locator('.gn-tooltip-error');
const links = (page: Page) => page.getByTestId('one-time-link');

/** Puts a new row in the table, not saved yet. */
async function draft(page: Page, loginId: string, name = 'Ada Lovelace') {
  await page.getByTestId('action-new').click();
  await expect(cellEditor(page, 'Login ID')).toBeFocused();
  await page.keyboard.type(loginId);
  await page.keyboard.press('Tab');
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
}

/** Adds an administrator and returns the link that was shown. */
async function add(page: Page, loginId: string) {
  await draft(page, loginId);
  await saveTable(page).click();
  await expect(page.getByTestId('link')).toHaveValue(/\/password#.+/);
  return page.getByTestId('link').inputValue();
}

/** The list draws only the rows in sight, and every run adds administrators to it. */
async function find(page: Page, loginId: string) {
  await page.getByTestId('search').fill(loginId);
  await page.getByTestId('search').press('Enter');
  await expect(rowOf(page, loginId)).toBeVisible();
}

test('an administrator is added, and the link is shown once and copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/system/en/administrators');
  await expect(page.getByText('gets a link to choose a password')).toBeVisible();
  await draft(page, 'sysadmin', 'Somebody');
  await saveTable(page).click();
  await expect(refusals(page)).toHaveText(['sysadmin · Login ID: Already in use.']);
  await expect(tip(page)).toHaveText('Already in use.');
  await expect(links(page)).toHaveCount(0);
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();
  await expect(refusals(page)).toHaveCount(0);

  const loginId = uniqueCode('a');
  const link = await add(page, loginId);
  const box = page.getByTestId('one-time-link');
  await expect(box).toContainText('Shown only now');
  await expect(box).toContainText('24 hours');
  await page.getByTestId('action-copy').click();
  await expect(page.getByTestId('action-copy')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await page.getByTestId('action-close').click();
  await expect(box).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-row-id]').first()).toBeVisible();
  await expect(box).toHaveCount(0);
  await find(page, loginId);
  await expect(rowOf(page, loginId)).toContainText('Ada Lovelace');
});

test('several are added and changed at once, each new one with a link of their own', async ({ page }) => {
  await open(page, '/system/en/administrators');
  const loginId = uniqueCode('a');
  await add(page, `${loginId}-1`);
  await page.getByTestId('action-close').click();
  await find(page, `${loginId}-1`);
  await typeInto(page, `${loginId}-1`, 'displayName', 'Grace Hopper');
  await cell(page, `${loginId}-1`, 'state').dblclick();
  await page.getByRole('option', { name: 'Inactive', exact: true }).click();
  await expect(cell(page, `${loginId}-1`, 'state')).toHaveText('Inactive');
  // A login ID is for ever, and somebody new is active.
  await cell(page, `${loginId}-1`, 'loginId').click();
  await page.keyboard.type('x');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await draft(page, `${loginId}-2`, 'Two');
  await draft(page, `${loginId}-3`, 'Three');
  await expect(saveTable(page)).toHaveText('Save (3)');
  await saveTable(page).click();
  await expect(page.getByText('3 rows saved.')).toBeVisible();
  await expect(rowOf(page, `${loginId}-1`)).toContainText('Grace HopperInactive');
  await expect(links(page)).toHaveCount(2);
  for (const [n, name] of [[2, 'Two'], [3, 'Three']]) await expect(links(page).filter({ hasText: `${name} (${loginId}-${n})` })).toHaveCount(1);
  const [one, other] = [await page.getByTestId('link').first().inputValue(), await page.getByTestId('link').last().inputValue()];
  expect(one).not.toBe(other);
  // One is closed, the other stays, also with another search.
  await links(page).first().getByTestId('action-close').click();
  await find(page, 'sysadmin');
  await expect(page.getByTestId('link')).toHaveValue(other);
});

test('nobody makes their own account inactive, in the table or in the panel', async ({ page }) => {
  await open(page, '/system/en/administrators');
  await find(page, 'sysadmin');
  await cell(page, 'sysadmin', 'state').dblclick();
  await page.getByRole('option', { name: 'Inactive', exact: true }).click();
  await saveTable(page).click();
  await expect(refusals(page)).toHaveText(['sysadmin · State: You cannot make your own account inactive.']);
  await expect(tip(page)).toHaveText('You cannot make your own account inactive.');
  await expect(cell(page, 'sysadmin', 'state').locator('[data-refused]')).toHaveCount(1);
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();
  await expect(cell(page, 'sysadmin', 'state')).toHaveText('Active');

  await openRow(page, 'sysadmin');
  await expect(panel(page).getByRole('heading', { name: 'sysadmin' })).toBeVisible();
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('You cannot make your own account inactive.')).toBeVisible();
});

test('a new link asks first and signs that person out', async ({ page, browser, baseURL }) => {
  await open(page, '/system/en/administrators');
  const loginId = uniqueCode('a');
  const token = (await add(page, loginId)).split('#')[1];
  const theirs = await (await browser.newContext({ baseURL })).newPage();
  const password = 'a long enough one';
  expect((await theirs.request.post('/api/system/auth/password', { data: { token, password } })).status()).toBe(204);
  await theirs.goto('/system/login?redirect=/system/en/log');
  await theirs.getByTestId('field-loginId').fill(loginId);
  await theirs.getByTestId('field-password').fill(password);
  await theirs.getByTestId('action-submit').click();
  await expect(theirs.getByTestId('account-menu')).toBeVisible();

  await page.getByTestId('action-close').click();
  await find(page, loginId);
  await openRow(page, loginId);
  await page.getByTestId('action-password-link').click();
  await expect(page.getByRole('alertdialog')).toContainText('signs the person out');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('link')).toHaveCount(0);
  await page.getByTestId('action-password-link').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByTestId('link')).not.toHaveValue(new RegExp(`#${token}$`));
  await theirs.reload();
  await expect(theirs).toHaveURL(/\/login/);

  // For oneself the question is another one.
  await find(page, 'sysadmin');
  await openRow(page, 'sysadmin');
  await expect(panel(page).getByRole('heading', { name: 'sysadmin' })).toBeVisible();
  await expect(page.getByTestId('link')).toHaveCount(0);
  await page.getByTestId('action-password-link').click();
  await expect(page.getByRole('alertdialog')).toContainText('This is your own account');
  await page.getByTestId('action-cancel').click();
  await theirs.context().close();
});
