import { expect, test } from '@playwright/test';
import { call, CODE_IN_USE, expectOverTheList, open, openRow, panel, row, uniqueCode } from './session';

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
  await expect(page).toHaveURL(/\/customers\?open=\d+$/);
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
  await expect(panel(page)).toContainText('Northwind');
  await page.getByTestId('action-edit').click();
  await expect(page.getByTestId('field-code')).toBeDisabled();

  await page.getByTestId('field-name').fill('Northwind Logistics');
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await page.getByTestId('action-suspend').click();
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Suspended')).toBeVisible();
  await page.getByTestId('action-activate').click();
  await expect(page.getByTestId('action-suspend')).toBeVisible();

  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  await expect(page).toHaveURL(`/system/en/customers?q=${code}`);
  await expect(row(page, code)).toContainText('Northwind Logistics');
});

test('a record opens over the list, which can still be searched, and the address names it', async ({ page }) => {
  const [first, second] = [uniqueCode('A').toUpperCase(), uniqueCode('B').toUpperCase()];
  for (const code of [first, second]) await call(page, 'post', '/customers', { code, name: `Customer ${code}`, contact: null });
  await open(page, `/system/en/customers?q=${first}`);
  await expect(row(page, first)).toBeVisible();
  await expectOverTheList(page, () => openRow(page, first), 'action-edit');
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();
  await expect(page).toHaveURL(/\/customers\?q=\w+&open=\d+$/);
  await page.reload();
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();

  // A search keeps the panel, and closing it waits for an answer about text that is not saved.
  await page.getByTestId('search').fill(second);
  await page.getByTestId('search').press('Enter');
  await expect(row(page, second)).toBeVisible();
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await openRow(page, second);
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
  await page.getByTestId('action-close-panel').click();
  await expect(panel(page)).toHaveCount(0);
  await page.goBack();
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
});

test('closing a record asks first when something is not saved', async ({ page }) => {
  await open(page, '/system/en/customers?open=new');
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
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

test('a customer that does not exist says so in the panel', async ({ page }) => {
  await open(page, '/system/en/customers?open=999999');
  await expect(page.getByTestId('record-panel').getByTestId('record-missing')).toContainText('This record does not exist');
});

test('a pressed row is marked, and opens nothing', async ({ page }) => {
  await open(page, '/system/en/customers');
  const first = page.locator('.gn-row').first();
  const colour = () => first.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await colour()).toBe('rgba(0, 0, 0, 0)');
  await first.getByRole('gridcell').nth(1).click();
  await page.mouse.move(0, 0);
  await expect.poll(colour).not.toBe('rgba(0, 0, 0, 0)');
  await expect(panel(page)).toHaveCount(0);
});
