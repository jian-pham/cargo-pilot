import { expect, test } from '@playwright/test';
import { open, openRow, row } from './session';

test('a program is found, renamed, and turned off only after a question', async ({ page }) => {
  await open(page, '/system/en/programs');
  await page.getByTestId('search').fill('doi tac');
  await page.getByTestId('search').press('Enter');
  await expect(page.locator('[data-row-id]')).toHaveCount(1);
  const partners = row(page, 'MDM_CMP_PTN');
  await expect(partners).toContainText('On');
  await openRow(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL(/open=MDM_CMP_PTN$/);
  await expect(page.getByTestId('record-panel')).toContainText('Open, Save');
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-nameEn').fill('');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required')).toBeVisible();
  await page.getByTestId('field-nameEn').fill('Partners');
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('alertdialog')).toContainText('its calls are refused, in every tenant');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-active')).not.toBeChecked();
  await page.getByTestId('action-submit').click();
  await page.getByTestId('action-confirm').click();
  await expect(partners).toContainText('Off');
  await expect(partners).toContainText('Partners');

  // Turning it on again asks nothing.
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-nameEn').fill('Trade partners');
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  await expect(partners).toContainText('On');
  await expect(partners).toContainText('Trade partners');
});

test('a screen of administration cannot be turned off', async ({ page }) => {
  await open(page, '/system/en/programs?open=ADM_ORG_USR');
  await page.getByTestId('action-edit').click();
  await expect(page.getByTestId('field-active')).toBeDisabled();
  await expect(page.getByText('A screen of administration cannot be turned off.')).toBeVisible();
});

test('a program that does not exist says so in the panel', async ({ page }) => {
  await open(page, '/system/en/programs?open=NOBODY');
  await expect(page.getByTestId('record-panel')).toContainText('This record does not exist');
});
