import { expect, test } from '@playwright/test';
import { confirmSave, expectChosen, open, uniqueCode } from './session';

const PASSWORD = 'correct horse battery';

test('a new administrator chooses a password with the link and signs in', async ({ page, browser, baseURL }) => {
  await open(page, '/system/en/administrators');
  const loginId = uniqueCode('a');
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'loginId');
  await page.keyboard.type(loginId);
  await page.keyboard.press('Tab');
  await page.keyboard.type('Ada Lovelace');
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  const path = `/system/password#${(await page.getByTestId('link').inputValue()).split('#')[1]}`;

  const theirs = await (await browser.newContext({ baseURL })).newPage();
  await theirs.goto(path);
  await expect(theirs).toHaveURL('/system/password');
  await theirs.getByTestId('action-submit').click();
  await expect(theirs.getByText('Required')).toBeVisible();
  await theirs.getByTestId('field-password').fill('too short');
  await theirs.getByTestId('field-repeated').fill('another');
  await theirs.getByTestId('action-submit').click();
  await expect(theirs.getByText('At least 12 characters.', { exact: true })).toBeVisible();
  await expect(theirs.getByText('The two passwords are not the same.')).toBeVisible();
  const choose = async () => {
    await theirs.getByTestId('field-password').fill(PASSWORD);
    await theirs.getByTestId('field-repeated').fill(PASSWORD);
    await theirs.getByTestId('action-submit').click();
  };
  await choose();
  await expect(theirs.getByText('Your password is set.')).toBeVisible();

  // The link works once.
  await theirs.goto('about:blank');
  await theirs.goto(path);
  await choose();
  await expect(theirs.getByText('This link was already used or is too old. Ask for a new one.')).toBeVisible();

  await theirs.goto('/system/login?redirect=/system/en/log');
  await theirs.getByTestId('field-loginId').fill(loginId);
  await theirs.getByTestId('field-password').fill(PASSWORD);
  await theirs.getByTestId('action-submit').click();
  await expect(theirs.getByTestId('account-menu')).toContainText('Ada Lovelace');
  await theirs.context().close();
});

test('another link opened in the same browser tab is read too', async ({ page }) => {
  await page.goto('/system/password');
  await expect(page.getByText('Open the link you received again.')).toBeVisible();
  await expect(page.getByTestId('action-submit')).toHaveCount(0);
  await page.evaluate(() => { location.hash = 'expired'; });
  await expect(page.getByTestId('field-password')).toBeVisible();
  await expect(page).toHaveURL('/system/password');
});
