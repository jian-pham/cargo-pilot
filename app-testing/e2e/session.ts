import type { Page } from '@playwright/test';

/** The menu is a strip of icons: an area opens the tree, and choosing the screen closes it. */
export async function openScreen(page: Page, code: string, area = 'MASTER') {
  await page.getByTestId(`area-${area}`).click();
  await page.getByTestId(`menu-${code}`).click();
}

export async function signIn(page: Page, tenant: string, loginId: string, password = 'cargopilot') {
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('Login ID').fill(loginId);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
