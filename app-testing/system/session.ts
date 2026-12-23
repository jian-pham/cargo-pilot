import { expect, type Page } from '@playwright/test';

/** Signs in and lands on `path`. */
export async function open(page: Page, path = '/tenants') {
  await page.goto(`/login?redirect=${encodeURIComponent(path)}`);
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(path);
  await expect(page.getByTestId('account-menu')).toBeVisible();
}

export const uniqueCode = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
