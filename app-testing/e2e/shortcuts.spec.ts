import { expect, test } from '@playwright/test';
import { openScreen, signIn } from './session';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
});

test('shortcuts of the whole application work anywhere, and those of a screen only on it', async ({ page }) => {
  await page.keyboard.press('Alt+n');
  await expect(page.getByRole('tab')).toHaveCount(1);
  await page.keyboard.press('Control+k');
  await page.getByTestId('menu-search').fill('partners');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  // The address changes a moment before the screen, and its keys, are there.
  await expect(page.getByTestId('action-new')).toBeVisible();
  await page.keyboard.press('Alt+n');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN_new');
  // Also while typing in a field.
  await page.getByLabel('Name').press('Control+s');
  await expect(page.getByText('Required').first()).toBeVisible();
  await page.keyboard.press('Alt+PageUp');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await expect(page.getByTestId('action-new')).toBeVisible();
  await page.keyboard.press('Alt+w');
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toHaveCount(0);
});

test('a popup covers the shortcuts of its screen, and a question covers all', async ({ page }) => {
  await openScreen(page, 'MDM_CMP_PTN');
  await page.keyboard.press('Control+/');
  const list = page.getByTestId('shortcuts');
  await expect(list).toContainText('On this screen');
  await expect(list).toContainText('Alt + N');
  await page.keyboard.press('Alt+n');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();

  await page.keyboard.press('Alt+n');
  await page.getByLabel('Name').fill('Half typed');
  await page.keyboard.press('Alt+w');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Alt+PageUp');
  await page.keyboard.press('Control+k');
  await expect(page.getByTestId('menu-search')).toBeHidden();
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN_new');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await page.keyboard.press('Alt+PageUp');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
});
