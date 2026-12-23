import { expect, test } from '@playwright/test';
import { open } from './session';

test('a visitor signs in, stays signed in over a reload, and signs out', async ({ page, context }) => {
  await page.goto('/customers?q=demo');
  await expect(page).toHaveURL('/login?redirect=%2Fcustomers%3Fq%3Ddemo');
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('wrong');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('The login ID or the password is wrong')).toBeVisible();
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL('/customers?q=demo');
  await expect(page.getByTestId('row-DEMO')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('row-DEMO')).toBeVisible();

  // No script can read a token, and nothing is left in the storage.
  expect(await page.evaluate(() => document.cookie)).not.toContain('refresh');
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect((await context.cookies()).find((c) => c.name === 'cp_system_refresh')).toMatchObject({ httpOnly: true, sameSite: 'Strict' });

  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-sign-out').click();
  await expect(page).toHaveURL('/login');
  await page.goto('/customers');
  await expect(page).toHaveURL(/\/login/);
});

test('signing in never leads to another site', async ({ page, baseURL }) => {
  for (const target of ['https://example.com/x', '//example.com', '/\\example.com', 'javascript:alert(1)']) {
    await page.goto(`/login?redirect=${encodeURIComponent(target)}`);
    await page.getByTestId('field-loginId').fill('sysadmin');
    await page.getByTestId('field-password').fill('cargopilot');
    await page.getByTestId('action-submit').click();
    await expect(page.getByTestId('account-menu')).toBeVisible();
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  }
});

test('the calls and pages of customers are not here', async ({ page }) => {
  await open(page, '/customers');
  expect((await page.request.post('/api/auth/login', { data: {} })).status()).toBe(404);
  expect((await page.request.get('/u/0/en/PARTNER')).status()).toBe(404);
});
