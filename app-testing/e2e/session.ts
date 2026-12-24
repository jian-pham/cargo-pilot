import { expect, type Locator, type Page } from '@playwright/test';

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

/** Closes the record beside the list. It lies over the menus at the end of the rows. */
export async function closePanel(page: Page) {
  const close = page.getByTestId('action-close-panel').filter({ visible: true });
  await expect(async () => {
    // It may be on its way out already.
    if (await close.count()) await close.click({ timeout: 1000 });
    await expect(close).toHaveCount(0, { timeout: 1000 });
  }).toPass();
}

/** Opens the menu at the end of a row, after closing a record that lies over it. The grid draws that column, which is pinned, in a second element with the same key. */
export async function openMenu(page: Page, row: Locator) {
  await closePanel(page);
  const key = await row.first().getAttribute('data-row-id');
  await page.locator(`[data-row-id="${key}"]`).getByTestId('row-actions').filter({ visible: true }).click();
}

/** Takes an entry of the menu of a row, found by a text in it. */
export async function openRow(page: Page, text: string, entry = 'view') {
  await openMenu(page, page.getByRole('row').filter({ has: page.getByRole('gridcell', { name: text, exact: true }) }));
  await page.getByTestId(`action-row-${entry}`).click();
}

/** Takes an entry of a shared select. Its list opens in the page, not in the browser. */
export async function choose(page: Page, select: Locator, entry: string) {
  await select.click();
  await page.getByRole('option', { name: entry, exact: true }).click();
}

/** The open record lies over the list, which keeps its width, and its buttons are in the bottom right corner. */
export async function expectOverTheList(page: Page, open: () => Promise<unknown>, last: string) {
  const list = page.locator('[role=grid]').filter({ visible: true }).first();
  const width = async () => Math.round((await list.boundingBox())!.width);
  const before = await width();
  await open();
  const button = panel(page).getByTestId(last);
  await expect(button).toBeVisible();
  expect(await width()).toBe(before);
  await expect(async () => {
    const [frame, main] = [(await panel(page).boundingBox())!, (await button.boundingBox())!];
    // It has slid in, and lies over the end of the list.
    expect(frame.x + frame.width).toBeCloseTo(page.viewportSize()!.width, 0);
    expect(frame.x + frame.width - main.x - main.width).toBeLessThan(30);
    expect(frame.y + frame.height - main.y - main.height).toBeLessThan(30);
  }).toPass();
}

/** The editor of a column in the row that is open. gridnova names it after the heading. */
export const editor = (page: Page, column: string) => page.locator('.gn-cell-row-editing').getByLabel(column, { exact: true });
export const saveRow = (page: Page) => page.getByTestId('action-list-save').filter({ visible: true }).click();
/** Saved or given up. */
export const rowClosed = (page: Page) => expect(page.getByTestId('action-list-save').filter({ visible: true })).toHaveCount(0);

/** The buttons of a list stand above it, never in it (ADR 0026). Asked while a row is open. */
export async function expectButtonsOutside(page: Page) {
  await expect(page.getByTestId('action-list-save').filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('grid').filter({ visible: true }).getByRole('button', { name: /^(Save|Cancel|Edit|Delete)$/ })).toHaveCount(0);
}

