import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

const question = (page: Page) => page.getByRole('alertdialog');

test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/MDM_CMP_PTN?open=new');
  await signIn(page, 'acme', 'admin');
  await expect(page.getByTestId('action-submit')).toBeVisible();
});

test('a form asks before it saves, once its fields are in order', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/api/partners')) calls.push(request.url()); });
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required').first()).toBeVisible();
  await expect(question(page)).toHaveCount(0);

  await page.getByLabel('Code').fill('BLUEOCEAN');
  await page.getByLabel('Name').fill('Taken');
  await page.keyboard.press('Control+s');
  await expect(question(page)).toContainText('Save?');
  await expect(question(page)).toContainText('What you entered will be saved.');
  await page.getByTestId('action-cancel').click();
  await expect(question(page)).toHaveCount(0);
  expect(calls).toEqual([]);
  await expect(page.getByLabel('Name')).toHaveValue('Taken');

  // The keyboard is on the button, so Enter is enough.
  await page.keyboard.press('Control+s');
  await expect(question(page).getByTestId('action-confirm')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(() => calls.length).toBe(1);
  await expect(question(page)).toHaveCount(0);
  await expect(page.getByLabel('Name')).toHaveValue('Taken');
});
