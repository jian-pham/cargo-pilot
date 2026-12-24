import { expect, test } from '@playwright/test';
import { call, uniqueCode } from './session';

const PASSWORD = 'correct horse battery';

test('an administrator chooses their own keys, which stay with the account', async ({ page, browser, baseURL }) => {
  // Somebody new: the keys stay with the account, and other tests press ours as sysadmin.
  const loginId = uniqueCode('k');
  const { link } = await call(page, 'post', '/administrators', { loginId, displayName: 'Kay Board' });
  await page.goto(`/system/password#${link.split('#')[1]}`);
  await page.getByTestId('field-password').fill(PASSWORD);
  await page.getByTestId('field-repeated').fill(PASSWORD);
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Your password is set.')).toBeVisible();

  const mine = await (await browser.newContext({ baseURL })).newPage();
  await mine.goto('/system/login?redirect=/system/en/customers');
  await mine.getByTestId('field-loginId').fill(loginId);
  await mine.getByTestId('field-password').fill(PASSWORD);
  await mine.getByTestId('action-submit').click();
  await expect(mine.getByTestId('account-menu')).toContainText('Kay Board');

  await mine.getByTestId('account-menu').click();
  await mine.getByTestId('action-shortcuts').click();
  await mine.getByTestId('view-all').click();
  // Only what this site has: no tabs, no search of the menu.
  await expect(mine.getByTestId('shortcuts').getByTestId(/^keys-/)).toHaveCount(3);
  const saved = mine.waitForResponse((answer) => answer.url().endsWith('/api/system/shortcuts') && answer.status() === 204);
  await mine.getByTestId('keys-list.new').click();
  await mine.keyboard.press('Control+s');
  await expect(mine.getByTestId('shortcut-question')).toContainText('Ctrl + S is already used by: Save.');
  await mine.getByTestId('action-leave-keys').click();
  await mine.getByTestId('keys-list.new').click();
  await mine.keyboard.press('Alt+a');
  await expect(mine.getByTestId('keys-list.new')).toHaveText('Alt + A');
  await saved;

  await mine.reload();
  await expect(mine.getByTestId('action-new')).toBeVisible();
  await mine.keyboard.press('Alt+a');
  await expect(mine.getByTestId('field-code')).toBeVisible();
  await mine.context().close();
});
