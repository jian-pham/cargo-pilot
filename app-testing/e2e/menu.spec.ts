import { expect, test } from '@playwright/test';
import { signIn } from './session';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('area-MDM')).toBeVisible();
});

test('the menu is a strip of icons, and choosing a screen opens a tab and closes the tree', async ({ page }) => {
  const strip = page.getByRole('navigation', { name: 'Menu' });
  const screen = page.getByTestId('menu-MDM_CMP_PTN');
  expect((await strip.boundingBox())!.width).toBeLessThanOrEqual(48);
  await expect(screen).toBeHidden();

  await page.getByRole('button', { name: 'Master data' }).click();
  await expect(page.getByRole('button', { name: 'Companies' })).toBeVisible();
  await expect(screen).toBeVisible();
  expect((await strip.boundingBox())!.width).toBeLessThanOrEqual(48);
  await screen.click();
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toHaveAttribute('aria-selected', 'true');
  await expect(screen).toBeHidden();

  // Choosing the screen that is already open closes it too.
  await page.getByTestId('area-MDM').click();
  await screen.click();
  await expect(screen).toBeHidden();
  await expect(page.getByRole('tab')).toHaveCount(2);
});

test('a level folds, and Escape closes the tree and gives the focus back', async ({ page }) => {
  const screen = page.getByTestId('menu-MDM_CMP_PTN');
  await page.getByTestId('area-MDM').click();
  await page.getByRole('button', { name: 'Companies' }).click();
  await expect(screen).toBeHidden();
  await page.getByRole('button', { name: 'Companies' }).click();
  await expect(screen).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('menu-search')).toBeHidden();
  await expect(page.getByTestId('area-MDM')).toBeFocused();
  await expect(page).toHaveURL('/u/0/en');
});

test('the search finds a screen without accents, and the keyboard opens it', async ({ page }) => {
  await page.goto('/u/0/vi');
  await page.getByTestId('action-menu-search').click();
  const box = page.getByTestId('menu-search');
  await expect(box).toBeFocused();
  await box.fill('khong co');
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeHidden();
  await box.press('Enter');
  await expect(page).toHaveURL('/u/0/vi');
  await box.fill('DU LIEU doi tac');
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeVisible();
  await box.press('ArrowDown');
  await expect(box).not.toBeFocused();
  await page.keyboard.press('ArrowUp');
  await box.press('Enter');
  await expect(page).toHaveURL('/u/0/vi/MDM_CMP_PTN');
  await expect(box).toBeHidden();
});

test('only the chosen area is unfolded, and a search looks in all of them', async ({ page }) => {
  test.skip(process.env.TRIAL !== 'on', 'only the trial pages give the menu a second area');
  await page.getByTestId('area-TRIAL').click();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeVisible();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeHidden();
  // Another icon while the tree is open goes straight there.
  await page.getByTestId('area-MDM').click();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeVisible();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeHidden();
  await page.getByTestId('menu-search').fill('grid');
  await expect(page.getByTestId('menu-FREIGHT_TRIAL')).toBeVisible();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeHidden();
  await page.getByTestId('menu-search').press('Enter');
  await expect(page).toHaveURL('/u/0/en/FREIGHT_TRIAL');
});
