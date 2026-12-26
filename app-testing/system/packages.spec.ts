import { expect, type Page, test } from '@playwright/test';
import { call, CODE_IN_USE, confirmSave, open, panel, uniqueCode } from './session';

/** The catalog sells a program only once it is built, so the real one may not have these yet. */
async function needPrograms(page: Page, ...codes: string[]) {
  const sold = (await call(page, 'get', '/programs')).map((program: { code: string }) => program.code);
  test.skip(codes.some((code) => !sold.includes(code)), `not all of ${codes} are sold`);
}

test('a package is checked, added, found and changed', async ({ page }) => {
  await needPrograms(page, 'SHIPMENT', 'FREIGHT');
  await open(page, '/system/en/packages');
  await page.getByTestId('action-new').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required')).toHaveCount(3);
  const code = uniqueCode('P').toUpperCase();
  await page.getByTestId('field-code').fill('BASIC');
  await page.getByTestId('field-name').fill('Starter');
  await page.getByTestId('field-maxUsers').fill('ten');
  await expect(page.getByTestId('field-maxUsers')).toHaveValue('');
  await page.getByTestId('field-maxUsers').fill('0');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Must be greater than zero.')).toBeVisible();
  await page.getByTestId('field-maxUsers').fill('10');
  await page.getByTestId('field-programs-SHIPMENT').click();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText(CODE_IN_USE)).toBeVisible();
  await page.getByTestId('field-code').fill(code);
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page).toHaveURL(/\/system\/en\/packages\?open=\d+$/);
  await expect(panel(page)).toContainText('Shipments');
  await page.getByTestId('action-edit').click();
  await expect(page.getByTestId('field-code')).toBeDisabled();
  await expect(page.getByTestId('field-programs-SHIPMENT')).toBeChecked();

  // Nobody has it yet, so taking a program away needs no question.
  await page.getByTestId('field-programs-SHIPMENT').click();
  await page.getByTestId('field-programs-FREIGHT').click();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await page.getByTestId('menu-packages').click();
  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  const row = page.locator(`[data-row-id="${code}"]`);
  await expect(row).toContainText('Freight');
  await expect(row).not.toContainText('Shipments');
});

test('taking a program away from a package in use asks first', async ({ page }) => {
  await needPrograms(page, 'SHIPMENT', 'INVOICE');
  await open(page, '/system/en/packages');
  const code = uniqueCode('P').toUpperCase();
  const { id } = await call(page, 'post', '/packages', { code, name: 'Starter', maxUsers: 10, programs: ['MDM_CMP_PTN', 'SHIPMENT'] });
  await call(page, 'post', '/tenants', {
    code: uniqueCode('t'), name: 'Initech', customerCode: 'DEMO', country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en',
    packageCode: code, startsOn: '2026-01-01', endsOn: null,
    connection: { host: 'postgres', port: 5432, databaseName: 'd', username: 'u', password: 'p', poolSize: 5 },
  });
  const programs = async () => (await call(page, 'get', `/packages/${id}`)).programs.sort();
  await page.goto(`/system/en/packages?open=${id}`);
  await page.getByTestId('action-edit').click();
  await expect(page.getByText('1 tenant has this package today.')).toBeVisible();

  await page.getByTestId('field-programs-SHIPMENT').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('alertdialog')).toContainText('1 tenant loses the screens of: Shipments.');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-programs-SHIPMENT')).not.toBeChecked();
  expect(await programs()).toEqual(['MDM_CMP_PTN', 'SHIPMENT']);
  await page.getByTestId('action-submit').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByText('Saved.')).toBeVisible();
  expect(await programs()).toEqual(['MDM_CMP_PTN']);

  // Adding takes nothing away.
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-programs-INVOICE').click();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect.poll(programs).toEqual(['INVOICE', 'MDM_CMP_PTN']);
});

test('closing a record asks first when its form is not saved', async ({ page }) => {
  await open(page, '/system/en/packages');
  const code = uniqueCode('P').toUpperCase();
  const { id } = await call(page, 'post', '/packages', { code, name: 'Starter', maxUsers: 10, programs: ['MDM_CMP_PTN'] });
  await page.goto(`/system/en/packages?open=${id}`);
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL('/system/en/packages');
});
