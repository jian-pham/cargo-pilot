import { expect, test } from '@playwright/test';
import { call, editor, editRow, open, openMenu, openRow, row, rowClosed, rowEntry, saveRow } from './session';

// They change the same programs, so they take turns.
test.describe.configure({ mode: 'default' });

test('a program is found below its area and group, read, and renamed in its row', async ({ page }) => {
  await open(page, '/system/en/programs');
  // A tree that is closed at first. An area is only a heading, so it has no menu, no editors and no switch.
  await expect(row(page, 'AREA:MDM').first()).toBeVisible();
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(0);
  await row(page, 'AREA:MDM').getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await editRow(page, 'AREA:MDM');
  await expect(page.locator('.gn-cell-row-editing')).toHaveCount(0);
  await expect(page.getByTestId('action-list-edit')).toBeDisabled();
  await expect(row(page, 'AREA:MDM').getByRole('switch')).toHaveCount(0);
  await page.getByTestId('search').fill('doi tac');
  await page.getByTestId('search').press('Enter');
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(3);
  const partners = row(page, 'MDM_CMP_PTN');
  await expect(page.getByTestId('on-MDM_CMP_PTN')).toBeChecked();
  await openRow(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL(/open=MDM_CMP_PTN$/);
  await expect(page.getByTestId('record-panel')).toContainText('Open, Save');
  // The panel is only read. Its "Edit" leads to the row.
  await page.getByTestId('action-edit').click();
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
  await expect(page.getByTestId('on-MDM_CMP_PTN')).toBeDisabled();
  await editor(page, 'Name').fill('');
  await editor(page, 'Name').press('Enter');
  await expect(page.getByText('Name is required')).toBeVisible();
  await editor(page, 'Name').fill('Partners');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(partners).toContainText('Partners');
  await editRow(page, 'MDM_CMP_PTN');
  await editor(page, 'Name').fill('Trade partners');
  await saveRow(page);
  await rowClosed(page);
  await expect(partners).toContainText('Trade partners');
});

test('a program that a link names is shown in the tree', async ({ page }) => {
  await open(page, '/system/en/programs?open=ADM_ORG_USR');
  await expect(row(page, 'ADM_ORG_USR')).toBeInViewport();
  await page.getByTestId('fold-ADM').click();
  await expect(row(page, 'ADM_ORG_USR')).toHaveCount(0);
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

test('AC-10 a name is written in a chosen language, and shown in the language of the reader, or else the main one', async ({ page }) => {
  // A language that nobody can choose yet. Its name is kept.
  const partner = (await call(page, 'get', '/programs')).find(({ code }: { code: string }) => code === 'MDM_CMP_PTN');
  await call(page, 'put', '/programs/MDM_CMP_PTN', { version: partner.version, names: { vi: 'Đối tác', ja: '取引先' } });
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await editRow(page, 'MDM_CMP_PTN');
  const name = editor(page, 'Names in other languages');
  const language = editor(page, 'Language');
  const choose = async (one: string) => { await language.click(); await page.getByRole('option', { name: one, exact: true }).click(); };
  await expect(language).toHaveText('Tiếng Việt');
  await expect(name).toHaveValue('Đối tác');
  await name.fill('Khách hàng');
  // Each keeps its text while the other one is shown, and one save takes both.
  await choose('English');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
  await name.fill('Customers');
  await choose('Tiếng Việt');
  await expect(name).toHaveValue('Khách hàng');
  // The same with the keys only.
  await page.keyboard.press('Shift+Tab');
  await expect(language).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Customers');
  await saveRow(page);
  await rowClosed(page);
  for (const part of ['ja: 取引先', 'vi: Khách hàng', 'en: Customers']) await expect(row(page, 'MDM_CMP_PTN')).toContainText(part);
  await editRow(page, 'MDM_CMP_PTN');
  await choose('English');
  await name.fill('');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(row(page, 'MDM_CMP_PTN')).not.toContainText('en:');
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Trade partners');
  await page.goto('/system/vi/programs?q=MDM_CMP_PTN');
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Khách hàng');
  await call(page, 'put', '/programs/MDM_CMP_PTN', { version: (await call(page, 'get', '/programs')).find(({ code }: { code: string }) => code === 'MDM_CMP_PTN').version, names: {} });
  await page.reload();
  // The own names are gone, so that of the product counts again.
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Đối tác');
});

test('AC-11, AC-12 an entry moved to the first place is first in the menu and in the programs, and each list leads to the other', async ({ page }) => {
  const programs = () => page.locator('[data-row-id^="ADM_ORG_"]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);
  const entries = () => page.locator('[data-row-id^="PROGRAM:ADM_ORG_"]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);
  await open(page, '/system/en/programs?q=ADM_ORG');
  await expect.poll(programs).toEqual(['ADM_ORG_OFC', 'ADM_ORG_USR', 'ADM_ORG_ROL']);
  // The tree shows the order, so there is no column for it.
  await expect(page.getByRole('columnheader', { name: 'Index' })).toHaveCount(0);
  await openRow(page, 'ADM_ORG_USR', 'menu');
  await expect(page).toHaveURL(/\/system\/en\/menu\?open=PROGRAM\.ADM_ORG_USR$/);
  const entry = row(page, 'PROGRAM:ADM_ORG_USR');
  await expect(entry).toBeInViewport();
  await expect(entry.filter({ has: page.locator('[data-open]') })).toHaveCount(1);
  await expect(page.getByTestId('record-panel')).toContainText('Place in the menu');
  await openMenu(page, entry);
  await rowEntry(page, 'up').click();
  await expect.poll(async () => (await entries())[0]).toBe('PROGRAM:ADM_ORG_USR');
  await openMenu(page, entry);
  await rowEntry(page, 'program').click();
  await expect(page).toHaveURL(/\/system\/en\/programs\?open=ADM_ORG_USR$/);
  await expect(page.getByTestId('record-panel').filter({ visible: true })).toContainText('Users');
  await expect.poll(programs).toEqual(['ADM_ORG_USR', 'ADM_ORG_OFC', 'ADM_ORG_ROL']);

  await openRow(page, 'ADM_ORG_USR', 'menu');
  await openMenu(page, entry);
  await rowEntry(page, 'standard').click();
  await expect.poll(entries).toEqual(['PROGRAM:ADM_ORG_OFC', 'PROGRAM:ADM_ORG_USR', 'PROGRAM:ADM_ORG_VUS', 'PROGRAM:ADM_ORG_ROL']);
});

test('a screen of administration cannot be turned off', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_USR');
  await expect(page.getByTestId('on-ADM_ORG_USR')).toBeDisabled();
});

test('a program that does not exist says so in the panel', async ({ page }) => {
  await open(page, '/system/en/programs?open=NOBODY');
  await expect(page.getByTestId('record-panel')).toContainText('This record does not exist');
});
