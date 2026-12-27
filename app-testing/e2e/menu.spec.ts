import { expect, test } from '@playwright/test';
import { signIn } from './session';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('area-MDM')).toBeVisible();
});

test('an area opens a panel over the screen, and choosing a screen opens a tab and closes the panel', async ({ page }) => {
  const main = page.getByRole('main');
  const screen = page.getByTestId('menu-MDM_CMP_PTN');
  const before = await main.boundingBox();
  await expect(screen).toBeHidden();

  await page.getByRole('button', { name: 'Master data' }).click();
  await expect(page.getByRole('heading', { name: 'Companies' })).toBeVisible();
  await expect(screen).toBeVisible();
  expect(await main.boundingBox()).toEqual(before);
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
  await expect(page.getByTestId('area-MDM')).toBeVisible();
  expect(await width()).toBe(48);
  await page.getByTestId('area-MDM').click();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('action-menu-resize').click();
  await expect(menu.getByText('Master data')).toBeVisible();

  await page.setViewportSize({ width: 390, height: 800 });
  expect(await width()).toBe(48);
  await expect(menu.getByText('Master data')).toBeHidden();
});

test('Escape closes the panel and gives the focus back', async ({ page }) => {
  await page.getByTestId('area-MDM').click();
  await expect(page.getByTestId('menu-search')).toBeFocused();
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

test('AC-36 a program without a page is in no menu, and its address answers 404 to an administrator', async ({ page }) => {
  await expect(page.getByTestId('area-OCE')).toHaveCount(0);
  await page.goto('/u/0/en/OCE_MST_OEM');
  await expect(page.getByText('You do not have access to this screen.')).toBeVisible();

  await page.context().clearCookies();
  await page.goto('/login');
  await page.getByRole('button', { name: 'Use another account' }).click();
  await signIn(page, 'acme', 'admin');
  await expect(page.getByTestId('area-ADM')).toBeVisible();
  await expect(page.getByTestId('area-OCE')).toHaveCount(0);
  await page.getByTestId('action-menu-search').click();
  await page.getByTestId('menu-search').fill('OCE_MST_OEM');
  await expect(page.getByTestId('menu-OCE_MST_OEM')).toHaveCount(0);
  expect((await page.goto('/u/1/en/OCE_MST_OEM'))!.status()).toBe(404);
  await expect(page).toHaveURL('/u/1/en/OCE_MST_OEM');
  await expect(page.getByTestId('tab-OCE_MST_OEM')).toHaveText(/Export master B\/L/);
  const missing = page.getByTestId('screen-missing').filter({ visible: true });
  await expect(missing).toHaveCount(1);
  await expect(missing).toContainText('404');
  await page.reload();
  await expect(missing).toHaveCount(1);
});

test('the panel shows only the chosen area, and a search looks in all of them', async ({ page }) => {
  test.skip(process.env.TRIAL !== 'on', 'only the trial pages give the menu a second area');
  await page.getByTestId('area-TRIAL').click();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeVisible();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeHidden();
  // Another icon while the panel is open goes straight there.
  await page.getByTestId('area-MDM').click();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeVisible();
  await expect(page.getByTestId('menu-COMPONENTS')).toBeHidden();
  await page.getByTestId('menu-search').fill('grid');
  await expect(page.getByTestId('menu-FREIGHT_TRIAL')).toBeVisible();
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toBeHidden();
  await page.getByTestId('menu-search').press('Enter');
  await expect(page).toHaveURL('/u/0/en/FREIGHT_TRIAL');
});
