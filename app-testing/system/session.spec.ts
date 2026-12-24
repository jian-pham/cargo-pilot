import { expect, test } from '@playwright/test';
import { open, row } from './session';

test('a visitor signs in, stays signed in over a reload, and signs out', async ({ page, context }) => {
  await page.goto('/system/customers?q=demo');
  await expect(page).toHaveURL('/system/login?redirect=%2Fsystem%2Fcustomers%3Fq%3Ddemo');
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('wrong');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('The login ID or the password is wrong')).toBeVisible();
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL('/system/customers?q=demo');
  await expect(row(page, 'DEMO')).toBeVisible();
  await page.reload();
  await expect(row(page, 'DEMO')).toBeVisible();

  // No script can read a token, and nothing is left in the storage.
  expect(await page.evaluate(() => document.cookie)).not.toContain('refresh');
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect((await context.cookies()).find((c) => c.name === 'cp_system_refresh')).toMatchObject({ httpOnly: true, sameSite: 'Strict' });

  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-sign-out').click();
  await expect(page).toHaveURL('/system/login');
  await page.goto('/system/customers');
  await expect(page).toHaveURL(/\/system\/login/);
});

test('signing in leads only to a page of system administration', async ({ page, baseURL }) => {
  for (const target of ['https://example.com/x', '//example.com', '/\\example.com', 'javascript:alert(1)', '/u/0/en/MDM_CMP_PTN']) {
    await page.goto(`/system/login?redirect=${encodeURIComponent(target)}`);
    await page.getByTestId('field-loginId').fill('sysadmin');
    await page.getByTestId('field-password').fill('cargopilot');
    await page.getByTestId('action-submit').click();
    await expect(page.getByTestId('account-menu')).toBeVisible();
    await expect(page).toHaveURL(`${baseURL}/system/tenants`);
  }
});

test('the sign-in of tenants does not know the system administrator', async ({ page }) => {
  await open(page, '/system/customers');
  await page.goto('/login');
  await expect(page.getByTestId('field-loginId')).toHaveValue('');
  await expect(page.getByText('System Administrator')).toBeHidden();
  expect((await page.request.post('/api/%73ystem/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } })).status()).toBe(404);
});

test('an unknown page says so inside the frame', async ({ page }) => {
  await open(page, '/system/nothing-here');
  await expect(page.getByText('This page does not exist.')).toBeVisible();
  await expect(page.getByTestId('menu-customers')).toBeVisible();
});
