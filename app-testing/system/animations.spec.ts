import { expect, test } from '@playwright/test';
import { signInAsSomebodyNew } from './session';

test('an administrator switches animations off, which stays with the account', async ({ page, browser, baseURL }) => {
  const mine = await signInAsSomebodyNew(page, await browser.newContext({ baseURL }), 'Stan Still');
  const moves = () => mine.getByRole('tabpanel').locator('> div').first().evaluate((screen) => getComputedStyle(screen).animationName);
  expect(await moves()).toBe('enter');
  const saved = mine.waitForResponse((answer) => answer.url().endsWith('/api/system/animations') && answer.status() === 204);
  await mine.getByTestId('account-menu').click();
  await expect(mine.getByTestId('menu-animations')).toBeChecked();
  await mine.getByTestId('menu-animations').click();
  await expect.poll(moves).toBe('none');
  await saved;

  await mine.reload();
  await expect(mine.getByRole('tabpanel')).toBeVisible();
  expect(await moves()).toBe('none');
  await mine.getByTestId('account-menu').click();
  await expect(mine.getByTestId('menu-animations')).not.toBeChecked();
  await mine.context().close();
});
