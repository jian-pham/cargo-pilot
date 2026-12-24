import { expect, type Page, test } from '@playwright/test';
import { CODE_IN_USE, editor, editRow, open, openRow, panel, row as rowOf, rowClosed, uniqueCode } from './session';

/** Adds an administrator, returns the link that was shown, and leaves the panel open. */
async function add(page: Page, loginId: string) {
  await page.getByTestId('action-new').click();
  await editor(page, 'Login ID').fill(loginId);
  await editor(page, 'Name').fill('Ada Lovelace');
  await page.keyboard.press('Enter');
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
  await page.getByTestId('action-new').click();
  await expect(page.getByText('You get a link')).toBeVisible();
  await expect(editor(page, 'Login ID')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Login ID is required')).toBeVisible();
  await editor(page, 'Login ID').fill('sysadmin');
  await editor(page, 'Name').fill('Somebody');
  await page.keyboard.press('Enter');
  await expect(page.getByText(CODE_IN_USE)).toBeVisible();
  await expect(editor(page, 'Name')).toHaveValue('Somebody');
  await page.getByTestId('action-list-cancel').click();
  await rowClosed(page);
  await expect(page.getByText(CODE_IN_USE)).toHaveCount(0);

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
  await expect(page).toHaveURL(/\/administrators\?open=\d+$/);
  await page.reload();
  await expect(panel(page).getByRole('heading', { name: loginId })).toBeVisible();
  await expect(box).toHaveCount(0);
  await find(page, loginId);
  await expect(rowOf(page, loginId)).toContainText('Ada Lovelace');
});

test('a name is changed, and an administrator is made inactive', async ({ page }) => {
  await open(page, '/system/en/administrators');
  const loginId = uniqueCode('a');
  await add(page, loginId);
  await find(page, loginId);
  const row = rowOf(page, loginId);
  await editRow(page, loginId);
  await expect(panel(page)).toHaveCount(0);
  await expect(editor(page, 'Login ID')).toHaveCount(0);
  await editor(page, 'Name').fill('Grace Hopper');
  await editor(page, 'State').click();
  await page.getByRole('option', { name: 'Inactive', exact: true }).click();
  await page.getByTestId('action-list-save').click();
  await rowClosed(page);
  await expect(row).toContainText('Grace Hopper');
  await expect(row).toContainText('Inactive');

  await find(page, 'sysadmin');
  // Nobody can shut oneself out.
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

  await page.getByTestId('action-password-link').click();
  await expect(page.getByRole('alertdialog')).toContainText('signs the person out');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('link')).toHaveValue(new RegExp(`#${token}$`));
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
