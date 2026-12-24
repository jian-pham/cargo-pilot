import { expect, test } from '@playwright/test';
import { open, openMenu, openRow, row } from './session';

// They change the same programs, so they take turns.
test.describe.configure({ mode: 'default' });

test('a program is found, renamed, and turned off only after a question', async ({ page }) => {
  await open(page, '/system/en/programs');
  await page.getByTestId('search').fill('doi tac');
  await page.getByTestId('search').press('Enter');
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(1);
  const partners = row(page, 'MDM_CMP_PTN');
  await expect(page.getByTestId('on-MDM_CMP_PTN')).toBeChecked();
  await openRow(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL(/open=MDM_CMP_PTN$/);
  await expect(page.getByTestId('record-panel')).toContainText('Open, Save');
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required')).toBeVisible();
  await page.getByTestId('field-name').fill('Partners');
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('alertdialog')).toContainText('its calls are refused, in every tenant');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-active')).not.toBeChecked();
  await page.getByTestId('action-submit').click();
  await page.getByTestId('action-confirm').click();
  await expect(partners).toBeVisible();
  await expect(page.getByTestId('on-MDM_CMP_PTN')).not.toBeChecked();
  await expect(partners).toContainText('Partners');

  // Turning it on again asks nothing.
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Trade partners');
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByTestId('on-MDM_CMP_PTN')).toBeChecked();
  await expect(partners).toContainText('Trade partners');
});

test('AC-13 a program is turned off and on in its row, and only off asks first', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  const on = page.getByTestId('on-MDM_CMP_PTN');
  await on.click();
  await page.getByTestId('action-cancel').click();
  await expect(on).toBeChecked();
  await on.click();
  await page.getByTestId('action-confirm').click();
  await expect(on).not.toBeChecked();
  await on.click();
  await expect(on).toBeChecked();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('AC-10 a name is shown in the language of the reader, or else the main one', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await openRow(page, 'MDM_CMP_PTN', 'edit');
  const names = page.getByTestId('field-names');
  await expect(names).toHaveValue(/"vi": "Đối tác"/);
  await names.fill('{"Vietnamese": "x"}');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Write a language of two letters and a name')).toBeVisible();
  await names.fill('{"vi": "Khách hàng", "ja": "取引先"}');
  await page.getByTestId('action-submit').click();
  await expect(page.getByTestId('record-panel')).toContainText('ja: 取引先, vi: Khách hàng');
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Trade partners');
  await page.goto('/system/vi/programs?q=MDM_CMP_PTN');
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Khách hàng');
  await openRow(page, 'MDM_CMP_PTN', 'edit');
  await page.getByTestId('field-names').fill('');
  await page.getByTestId('action-submit').click();
  // The own names are gone, so that of the product counts again.
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Đối tác');
});

test('AC-11, AC-12 the index of a program is its place in the menu, and each list leads to the other', async ({ page }) => {
  const indexes = () => page.locator('[data-row-id^="ADM_ORG_"]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);
  await open(page, '/system/en/programs?q=ADM_ORG');
  await expect.poll(indexes).toEqual(['ADM_ORG_OFC', 'ADM_ORG_USR', 'ADM_ORG_ROL']);
  await openRow(page, 'ADM_ORG_USR', 'edit');
  await page.getByTestId('field-index').fill('99');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Not valid.')).toBeVisible();
  await page.getByTestId('field-index').fill('1');
  await page.getByTestId('action-submit').click();
  await expect.poll(indexes).toEqual(['ADM_ORG_USR', 'ADM_ORG_OFC', 'ADM_ORG_ROL']);
  await page.getByTestId('action-close-panel').click();

  await openRow(page, 'ADM_ORG_USR', 'menu');
  await expect(page).toHaveURL(/\/system\/en\/menu\?open=PROGRAM\.ADM_ORG_USR$/);
  const entry = row(page, 'PROGRAM:ADM_ORG_USR');
  await expect(entry).toBeInViewport();
  await expect(entry.filter({ has: page.locator('[data-open]') })).toHaveCount(1);
  await expect(page.getByTestId('record-panel')).toContainText('Place in the menu');
  await openMenu(page, entry);
  await page.getByTestId('action-row-standard').click();
  await expect(entry.getByRole('gridcell').first()).toHaveText(/^\d+\.\d+\.2$/);
  await openMenu(page, entry);
  await page.getByTestId('action-row-program').click();
  await expect(page).toHaveURL(/\/system\/en\/programs\?open=ADM_ORG_USR$/);
  await expect(page.getByTestId('record-panel').filter({ visible: true })).toContainText('Users');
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
