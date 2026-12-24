import { expect, test } from '@playwright/test';
import { signIn } from './session';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('area-MASTER')).toBeVisible();
});

test('an area opens a panel over the screen, and choosing a screen opens a tab and closes the panel', async ({ page }) => {
  const main = page.getByRole('main');
  const screen = page.getByTestId('menu-PARTNER');
  const before = await main.boundingBox();
  await expect(screen).toBeHidden();

  await page.getByRole('button', { name: 'Master data' }).click();
  await expect(page.getByRole('heading', { name: 'Companies' })).toBeVisible();
  await expect(screen).toBeVisible();
  expect(await main.boundingBox()).toEqual(before);
  await screen.click();
  await expect(page).toHaveURL('/u/0/en/PARTNER');
  await expect(page.getByTestId('tab-PARTNER')).toHaveAttribute('aria-selected', 'true');
  await expect(screen).toBeHidden();

  // Choosing the screen that is already open closes it too.
  await page.getByTestId('area-MASTER').click();
  await screen.click();
  await expect(screen).toBeHidden();
  await expect(page.getByRole('tab')).toHaveCount(2);
});

test('the menu shows names, shrinks to icons, and stays so after a reload', async ({ page }) => {
  const menu = page.getByRole('navigation', { name: 'Menu' });
  const width = async () => (await menu.boundingBox())!.width;
  await expect(menu.getByText('Master data')).toBeVisible();
  expect(await width()).toBe(240);

  await page.getByTestId('action-menu-resize').click();
  await expect(menu.getByText('Master data')).toHaveCount(0);
  await expect(page.getByTestId('action-menu-resize')).toBeFocused();
  expect(await width()).toBe(48);
  await page.reload();
  await expect(page.getByTestId('area-MASTER')).toBeVisible();
  expect(await width()).toBe(48);
  await page.getByTestId('area-MASTER').click();
  await expect(page.getByTestId('menu-PARTNER')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('action-menu-resize').click();
  await expect(menu.getByText('Master data')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 800 });
  expect(await width()).toBe(48);
  await expect(menu.getByText('Master data')).toBeHidden();
});

test('Escape closes the panel and gives the focus back', async ({ page }) => {
  await page.getByTestId('area-MASTER').click();
  await expect(page.getByTestId('menu-search')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('menu-search')).toBeHidden();
  await expect(page.getByTestId('area-MASTER')).toBeFocused();
  await expect(page).toHaveURL('/u/0/en');
});

test('the search finds a screen without accents, and the keyboard opens it', async ({ page }) => {
  await page.goto('/u/0/vi');
  await page.getByTestId('action-menu-search').click();
  const box = page.getByTestId('menu-search');
  await expect(box).toBeFocused();
  await box.fill('khong co');
  await expect(page.getByTestId('menu-PARTNER')).toBeHidden();
  await box.press('Enter');
  await expect(page).toHaveURL('/u/0/vi');
  await box.fill('DU LIEU doi tac');
  await expect(page.getByTestId('menu-PARTNER')).toBeVisible();
  await box.press('ArrowDown');
  await expect(box).not.toBeFocused();
  await page.keyboard.press('ArrowUp');
  await box.press('Enter');
  await expect(page).toHaveURL('/u/0/vi/PARTNER');
  await expect(box).toBeHidden();
});

test('the panel shows only the chosen area, and a search looks in all of them', async ({ page }) => {
  test.skip(process.env.TRIAL !== 'on', 'only the trial pages give the menu a second area');
  await page.getByTestId('area-TRIAL').click();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeVisible();
  await expect(page.getByTestId('menu-PARTNER')).toBeHidden();
  // Another icon while the panel is open goes straight there.
  await page.getByTestId('area-MASTER').click();
  await expect(page.getByTestId('menu-PARTNER')).toBeVisible();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeHidden();
  await page.getByTestId('menu-search').fill('grid');
  await expect(page.getByTestId('menu-FREIGHT_TRIAL')).toBeVisible();
  await expect(page.getByTestId('menu-PARTNER')).toBeHidden();
  await page.getByTestId('menu-search').press('Enter');
  await expect(page).toHaveURL('/u/0/en/FREIGHT_TRIAL');
});
