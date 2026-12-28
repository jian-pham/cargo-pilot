import { expect, type Page, test } from '@playwright/test';
import { openScreen, signIn } from './session';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
});

/** The address changes a moment before the tab is drawn, and the keys belong to what is drawn. */
const partners = (page: Page) => expect(page.getByRole('tab', { name: 'Trade partners', selected: true })).toBeVisible();

test('shortcuts of the whole application work anywhere, and those of a screen only on it', async ({ page }) => {
  await page.keyboard.press('Alt+n');
  await expect(page.getByRole('tab')).toHaveCount(1);
  await page.keyboard.press('Control+k');
  await page.getByTestId('menu-search').fill('partners');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/u/0/en/partners');
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();
  await page.keyboard.press('Alt+n');
  await expect(page).toHaveURL('/u/0/en/partners?open=new');
  // Also while typing in a field.
  await page.getByLabel('Name').press('Control+s');
  await expect(page.getByText('Required').first()).toBeVisible();
  await page.keyboard.press('Alt+PageUp');
  // The address changes a moment before the tab does, and the next key counts from the tab.
  await expect(page.getByTestId('tab-HOME')).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL('/u/0/en');
  await page.keyboard.press('Alt+PageDown');
  await expect(page).toHaveURL('/u/0/en/partners?open=new');
  await partners(page);
  await page.keyboard.press('Alt+w');
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toHaveCount(0);
});

test('a popup covers the shortcuts of its screen, also a question, and those of the application go on', async ({ page }) => {
  await openScreen(page, 'MDM_CMP_PTN');
  // The list says what works at the moment it opens, so the screen has to be there.
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();
  await page.keyboard.press('Control+/');
  const list = page.getByTestId('shortcuts');
  await expect(list).toContainText('On this screen');
  await expect(list).toContainText('Alt + N');
  await page.keyboard.press('Alt+n');
  await expect(page).toHaveURL('/u/0/en/partners');
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();

  await page.keyboard.press('Alt+n');
  await page.getByLabel('Name').fill('Half typed');
  await page.keyboard.press('Alt+w');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Alt+PageUp');
  await expect(page).toHaveURL('/u/0/en');
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await page.keyboard.press('Alt+PageDown');
  await expect(page).toHaveURL('/u/0/en/partners?open=new');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
});

test('the menu of the account leads to the list of shortcuts', async ({ page }) => {
  await openScreen(page, 'MDM_CMP_PTN');
  await partners(page);
  await page.getByTestId('account-menu').click();
  await expect(page.getByTestId('action-shortcuts')).toContainText('Ctrl + /');
  await page.getByTestId('action-shortcuts').click();
  const list = page.getByTestId('shortcuts');
  await expect(list).toContainText('Alt + N');
  await expect(list).toContainText('Ctrl + K');
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
});
