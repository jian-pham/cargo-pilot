import type { Locator, Page } from '@playwright/test';

/** An area of the side menu opens the panel, and choosing the screen closes it. */
export async function openScreen(page: Page, code: string, area = 'MDM') {
  await page.getByTestId(`area-${area}`).click();
  await page.getByTestId(`menu-${code}`).click();
}

export async function signIn(page: Page, tenant: string, loginId: string, password = 'cargopilot') {
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('Login ID').fill(loginId);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  // The HTML of the server shows buttons a moment before its scripts answer them. A refused sign-in stays on its page.
  await page.locator('[data-ready=true]').or(page.getByRole('alert').filter({ hasText: /\S/ })).first().waitFor();
}

/** The record beside its list (ADR 0026). */
export const panel = (page: Page) => page.locator('[role=tabpanel]:not([hidden])').getByTestId('record-panel');

/** Takes an entry of the menu at the start of a row, found by a text in it. */
export async function openRow(page: Page, text: string, entry = 'view') {
  await page.getByRole('row').filter({ has: page.getByRole('gridcell', { name: text, exact: true }) }).getByTestId('row-actions').click();
  await page.getByTestId(`action-row-${entry}`).click();
}

/** Takes an entry of a shared select. Its list opens in the page, not in the browser. */
export async function choose(page: Page, select: Locator, entry: string) {
  await select.click();
  await page.getByRole('option', { name: entry, exact: true }).click();
}
