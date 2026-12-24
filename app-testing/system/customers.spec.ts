import { expect, test } from '@playwright/test';
import { call, CODE_IN_USE, open, row, uniqueCode } from './session';

test('a customer is added, changed, suspended and activated', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('action-new').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required')).toHaveCount(2);
  const code = uniqueCode('C').toUpperCase();
  await page.getByTestId('field-code').fill('DEMO');
  await page.getByTestId('field-name').fill('Northwind');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText(CODE_IN_USE)).toBeVisible();
  await page.getByTestId('field-code').fill(code);
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(/\/customers\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Northwind' })).toBeVisible();
  await expect(page.getByTestId('field-code')).toBeDisabled();

  await page.getByTestId('field-name').fill('Northwind Logistics');
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await page.getByTestId('action-suspend').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByText('Suspended')).toBeVisible();
  await page.getByTestId('action-activate').click();
  await expect(page.getByTestId('action-suspend')).toBeVisible();

  await page.getByTestId('menu-customers').click();
  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  await expect(page).toHaveURL(`/system/en/customers?q=${code}`);
  await expect(row(page, code)).toContainText('Northwind Logistics');
});

test('leaving a page asks first when something is not saved', async ({ page }) => {
  await open(page, '/system/en/customers/new');
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('menu-customers').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('menu-customers').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL('/system/en/customers');
});

test('the list has pages', async ({ page }) => {
  const prefix = uniqueCode('Q').toUpperCase();
  const codeOf = (n: number) => `${prefix}${String(n).padStart(2, '0')}`;
  for (let n = 1; n <= 51; n++) await call(page, 'post', '/customers', { code: codeOf(n), name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  await page.getByTestId('action-next').click();
  await expect(page).toHaveURL(`/system/en/customers?q=${prefix}&page=2`);
  await expect(row(page, codeOf(51))).toBeVisible();
});
