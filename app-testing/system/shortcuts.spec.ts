import { expect, test } from '@playwright/test';
import { expectChosen, signInAsSomebodyNew } from './session';

test('an administrator chooses their own keys, which stay with the account', async ({ page, browser, baseURL }) => {
  const mine = await signInAsSomebodyNew(page, await browser.newContext({ baseURL }), 'Kay Board');

  await mine.getByTestId('account-menu').click();
  await mine.getByTestId('action-shortcuts').click();
  await mine.getByTestId('view-all').click();
  // Only what this site has: no search of the menu.
  await expect(mine.getByTestId('shortcuts').getByTestId(/^keys-/)).toHaveCount(7);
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
  await expectChosen(mine, 'new-1', 'code');
  await mine.context().close();
});
