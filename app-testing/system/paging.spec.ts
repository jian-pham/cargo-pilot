import { expect, type Page, test } from '@playwright/test';
import { call, open, row, uniqueCode } from './session';

const current = (page: Page) => page.locator('[aria-current=page][data-testid^=page-]');
async function rowsOnPage(page: Page, size: number) {
  await page.getByTestId('page-size').click();
  await page.getByRole('option', { name: `${size} / page`, exact: true }).click();
}

test('the user goes to a page by its number and chooses the rows of a page', async ({ page }) => {
  const prefix = uniqueCode('P').toUpperCase();
  for (let n = 101; n <= 145; n++) await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  // 45 fit on one page of 50.
  await expect(row(page, `${prefix}101`)).toBeVisible();
  await expect(page.getByTestId('page-size')).toContainText('50 / page');
  await expect(page.getByTestId('page-2')).toHaveCount(0);
  await expect(page.getByTestId('action-next')).toBeDisabled();

  await rowsOnPage(page, 20);
  await expect(page).toHaveURL(/size=20/);
  await page.getByTestId('page-3').click();
  await expect(row(page, `${prefix}141`)).toBeVisible();
  await expect(current(page)).toHaveText('3');
  await expect(page.getByTestId('action-next')).toBeDisabled();
  await row(page, `${prefix}142`).click();
  await expect(page.getByTestId('row-position')).toHaveText('Row 42 / 45');
  await page.reload();
  await expect(row(page, `${prefix}141`)).toBeVisible();
  await expect(page.getByTestId('page-size')).toContainText('20 / page');

  // The first row that was shown is on the only page of 100.
  await rowsOnPage(page, 100);
  await expect(current(page)).toHaveText('1');
  await expect(row(page, `${prefix}101`)).toBeVisible();
  await page.goBack();
  await expect(current(page)).toHaveText('3');

  // Another search starts at its first page and keeps the number of rows.
  await page.getByTestId('search').fill(`${prefix}1`);
  await page.getByTestId('search').press('Enter');
  await expect(current(page)).toHaveText('1');
  await expect(page.getByTestId('page-size')).toContainText('20 / page');
});

test('an address with a wrong number of rows shows the usual ones', async ({ page }) => {
  await open(page, '/system/en/log?size=5000');
  await expect(page.getByTestId('page-size')).toContainText('50 / page');
});
