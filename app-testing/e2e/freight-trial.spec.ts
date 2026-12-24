import { expect, test } from '@playwright/test';
import { signIn } from './session';

// What a freight screen needs of the grid. Only in a build with NEXT_PUBLIC_TRIAL=on; see components.spec.ts.
test.skip(process.env.TRIAL !== 'on', 'the application was built without the trial pages');
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

type Line = Record<string, unknown>;

test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/FREIGHT_TRIAL');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByText('Ocean freight')).toBeVisible();
});

test('the heading has two levels and the last row adds up', async ({ page }) => {
  await expect(page.getByRole('columnheader', { name: 'Buying' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Selling' })).toBeVisible();
  await expect(page.getByText('1,440.2', { exact: true })).toBeVisible();
  await expect(page.getByText('1,755.4', { exact: true })).toBeVisible();
});

test('a cell is edited, a locked row is not, and rows are pasted from a spreadsheet', async ({ page }) => {
  const rows = async () => {
    await page.getByRole('button', { name: 'Show the rows' }).click();
    return JSON.parse(await page.getByTestId('rows').innerText()) as Line[];
  };
  await page.getByText('Documents').dblclick();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Documentation');
  await page.keyboard.press('Enter');
  await page.getByText('Ocean freight').dblclick();
  await page.keyboard.type('X');
  await page.keyboard.press('Escape');
  let lines = await rows();
  expect(lines[2]!.charge).toBe('Documentation');
  expect(lines[0]!.charge).toBe('Ocean freight');

  // As Excel puts it on the clipboard. It starts on the locked first row and ends below the last one.
  await page.evaluate(() => navigator.clipboard.writeText(['A', 'B', 'C', 'D', 'E', 'F'].map((c, i) => `Paste ${c}\tEUR\t${i + 1}\t1,234.50`).join('\r\n')));
  await page.getByRole('gridcell', { name: 'Ocean freight' }).click();
  await page.keyboard.press('Control+V');
  await expect(page.getByRole('gridcell', { name: 'Paste B' })).toBeVisible();
  lines = await rows();
  // The two lines that did not fit became new rows.
  expect(lines).toHaveLength(6);
  expect(lines[5]).toMatchObject({ charge: 'Paste F', buyRate: 1234.5 });
  expect(lines[0]!.charge).toBe('Ocean freight');
  expect(lines[1]).toMatchObject({ charge: 'Paste B', currency: 'EUR', buyQty: 2, buyRate: 1234.5 });
});

test('the pressed row of a table for editing is marked', async ({ page }) => {
  await page.getByRole('gridcell', { name: 'Documents', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Documents' });
  await expect.poll(() => row.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
});
