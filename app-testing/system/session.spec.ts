import { expect, test } from '@playwright/test';
import { choose, open, row } from './session';

test('a visitor signs in, stays signed in over a reload, and signs out', async ({ page, context }) => {
  await page.goto('/system/customers?q=demo');
  await expect(page).toHaveURL('/system/login?redirect=%2Fsystem%2Fen%2Fcustomers%3Fq%3Ddemo');
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('wrong');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('The login ID or the password is wrong')).toBeVisible();
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL('/system/en/customers?q=demo');
  await expect(row(page, 'DEMO')).toBeVisible();
  await page.reload();
  await expect(row(page, 'DEMO')).toBeVisible();

  // No script can read a token, and the storage holds only which tabs are open.
  expect(await page.evaluate(() => document.cookie)).not.toContain('refresh');
  expect(await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)])).toEqual(['cargo-pilot.tabs.system administration/sysadmin']);
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toMatch(/token|eyJ/i);
  expect((await context.cookies()).find((c) => c.name === 'cp_system_refresh')).toMatchObject({ httpOnly: true, sameSite: 'Strict' });

  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-sign-out').click();
  await expect(page).toHaveURL('/system/login');
  await page.goto('/system/en/customers');
  await expect(page).toHaveURL(/\/system\/login/);
});

test('the language is in the address, wins over the remembered one, and is completed when it is missing', async ({ page, baseURL }) => {
  await open(page, '/system/en/customers?q=demo');
  await page.goto('/system/vi/customers?q=demo');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByTestId('menu-packages')).toHaveAttribute('href', '/system/vi/packages');
  // Nothing was chosen yet, so an address without a language is in English.
  await page.goto('/system/customers?q=demo');
  await expect(page).toHaveURL('/system/en/customers?q=demo');

  await page.context().addCookies([{ name: 'locale', value: 'vi', url: baseURL! }]);
  await page.goto('/system/en/customers?q=demo');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('/system');
  await expect(page).toHaveURL('/system/vi/tenants');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});

test('changing the language keeps the page and its search, also while signing in', async ({ page }) => {
  await page.goto('/system/en/customers?q=demo');
  await choose(page, page.getByTestId('language'), 'Tiếng Việt');
  await expect(page).toHaveURL('/system/login?redirect=%2Fsystem%2Fvi%2Fcustomers%3Fq%3Ddemo');
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL('/system/vi/customers?q=demo');
  await expect(row(page, 'DEMO')).toBeVisible();

  await page.getByTestId('account-menu').click();
  await page.getByTestId('menu-language').click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page).toHaveURL('/system/en/customers?q=demo');
  await expect(row(page, 'DEMO')).toBeVisible();
});

test('signing in leads only to a page of system administration', async ({ page, baseURL }) => {
  for (const target of ['https://example.com/x', '//example.com', '/\\example.com', 'javascript:alert(1)', '/u/0/en/MDM_CMP_PTN']) {
    await page.goto(`/system/login?redirect=${encodeURIComponent(target)}`);
    await page.getByTestId('field-loginId').fill('sysadmin');
    await page.getByTestId('field-password').fill('cargopilot');
    await page.getByTestId('action-submit').click();
    await expect(page.getByTestId('account-menu')).toBeVisible();
    await expect(page).toHaveURL(`${baseURL}/system/en/tenants`);
  }
});

test('the sign-in of tenants does not know the system administrator', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.goto('/login');
  await expect(page.getByTestId('field-loginId')).toHaveValue('');
  await expect(page.getByText('System Administrator')).toBeHidden();
  expect((await page.request.post('/api/%73ystem/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } })).status()).toBe(404);
});

test('an unknown page or record says so inside the frame, and leads back', async ({ page }) => {
  await open(page, '/system/en/nothing-here');
  for (const [address, box, text] of [
    ['/system/en/nothing-here', 'screen-missing', 'This page does not exist.'],
    ['/system/en/starting-roles?open=NOBODY', 'record-missing', 'This record does not exist'],
  ]) {
    await page.goto(address!);
    await expect(page.getByTestId(box!)).toContainText(text!);
    await expect(page.getByTestId('status-code')).toHaveText('404');
    await expect(page.getByTestId('menu-customers')).toBeVisible();
    await page.getByTestId('action-home').click();
    await expect(page).toHaveURL('/system/en/tenants');
  }
});

test('the menu shows names, shrinks to icons, and stays so after a reload', async ({ page }) => {
  await open(page);
  const menu = page.getByRole('navigation', { name: 'Menu' });
  const width = async () => (await menu.boundingBox())!.width;
  await expect(menu.getByText('Packages')).toBeVisible();
  expect(await width()).toBe(240);
  await page.getByTestId('action-menu-resize').click();
  await expect(menu.getByText('Packages')).toHaveCount(0);
  await expect(page.getByTestId('action-menu-resize')).toBeFocused();
  await page.reload();
  await expect(page.getByTestId('menu-packages')).toBeVisible();
  expect(await width()).toBe(48);
  await page.getByTestId('menu-packages').hover();
  await expect(page.getByRole('tooltip').or(page.locator('[data-slot=tooltip-content]')).first()).toHaveText('Packages');
  await page.getByRole('link', { name: 'Packages' }).click();
  await expect(page).toHaveURL('/system/en/packages');
  await expect(page.getByTestId('menu-packages')).toHaveAttribute('aria-current', 'page');

  await page.getByTestId('action-menu-resize').click();
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await width()).toBe(48);
});

test('the menu of the account leads to the list of shortcuts', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-shortcuts').click();
  await expect(page.getByTestId('shortcuts')).toContainText('Alt + N');
});

test('what is typed before the page has its scripts is kept', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/*.js*', async (route) => { await held; await route.continue(); });
  await page.goto('/system/login', { waitUntil: 'commit' });
  await page.getByTestId('field-loginId').fill('typed-early');
  release();
  await expect(page.getByTestId('action-submit')).toBeEnabled();
  await page.getByTestId('field-password').fill('later');
  await expect(page.getByTestId('field-loginId')).toHaveValue('typed-early');
});
