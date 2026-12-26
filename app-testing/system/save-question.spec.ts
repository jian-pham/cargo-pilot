import { expect, test } from '@playwright/test';
import { call, cell, confirmSave, open, typeInto, uniqueCode } from './session';

test('a table asks before it saves, and says in a toast at the top right that it did', async ({ page }) => {
  const code = uniqueCode('Q').toUpperCase();
  await call(page, 'post', '/customers', { code, name: 'Before', contact: null });
  await open(page, `/system/en/customers?q=${code}`);
  await typeInto(page, code, 'name', 'After');
  const question = page.getByRole('alertdialog');
  await page.getByTestId('action-table-save').click();
  await expect(question).toContainText('1 row will be saved.');
  await page.getByTestId('action-cancel').click();
  await expect(question).toHaveCount(0);
  expect((await call(page, 'get', `/customers?q=${code}`))[0].name).toBe('Before');
  await expect(cell(page, code, 'name')).toHaveText('After');

  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: '1 row saved.' });
  await expect(toast).toBeVisible();
  // It has come in from the right. The menu of the account stays free.
  await expect(async () => {
    const box = (await toast.boundingBox())!;
    expect(page.viewportSize()!.width - box.x - box.width).toBeCloseTo(16, 0);
    const account = (await page.getByTestId('account-menu').boundingBox())!;
    expect(box.y).toBeGreaterThan(account.y + account.height);
    expect(box.y).toBeLessThan(80);
  }).toPass();
  expect((await call(page, 'get', `/customers?q=${code}`))[0].name).toBe('After');
});
