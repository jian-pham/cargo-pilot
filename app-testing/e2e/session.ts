import { expect, type Locator, type Page } from '@playwright/test';

/** An area of the side menu opens the panel, and choosing the screen closes it. */
export async function chooseInMenu(page: Page, code: string, area = 'MDM') {
  await page.getByTestId(`area-${area}`).click();
  await page.getByTestId(`menu-${code}`).click();
}

/**
 * Ends when this tab is shown. The address changes a moment before the page is drawn, so waiting for the address alone lets a test type into
 * the tab that is left.
 */
export const tabShown = (page: Page, tab: string) => expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute('aria-selected', 'true');

/** Goes to a tab that is open. */
export async function goToTab(page: Page, tab: string) {
  await page.getByTestId(`tab-${tab}`).click();
  await tabShown(page, tab);
}

/** Ends when the tab of the screen is shown: a click before that would hold on to a button of the tab that is left. */
export async function openScreen(page: Page, code: string, area?: string) {
  await chooseInMenu(page, code, area);
  await tabShown(page, code);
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

/** Closes the record beside the list. */
export async function closePanel(page: Page) {
  const close = page.getByTestId('action-close-panel').filter({ visible: true });
  await expect(async () => {
    // It may be on its way out already.
    if (await close.count()) await close.click({ timeout: 1000 });
    await expect(close).toHaveCount(0, { timeout: 1000 });
  }).toPass();
}

/** An entry of the menu of a row. The menu belongs to gridnova, which knows no `data-testid`. */
export const rowEntry = (page: Page, entry: string) => page.locator(`[data-id="action-row-${entry}"]`);

/** Opens the menu of a row with a right click on its first cell, which an open record does not cover. */
export async function openMenu(page: Page, row: Locator) {
  await row.first().getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menu')).toBeVisible();
}

export const rowOf = (page: Page, text: string) => page.getByRole('row').filter({ has: page.getByRole('gridcell', { name: text, exact: true }) }).first();

/** Searches the list that is shown. A long list draws only the rows in sight, so a row further down has to be searched for. */
export async function search(page: Page, text: string) {
  const box = page.getByTestId('search').filter({ visible: true });
  await box.fill(text);
  await box.press('Enter');
}

/** Takes an entry of the menu of a row, found by a text in it. */
export async function openRow(page: Page, text: string, entry = 'detail') {
  await openMenu(page, rowOf(page, text));
  await rowEntry(page, entry).click();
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

/** Answers the question that comes before every save (`form.Frame`, `useTableEditing`). One with a message of its own is answered where it is tested. */
export async function confirmSave(page: Page) {
  await page.getByRole('alertdialog').filter({ visible: true }).getByTestId('action-confirm').click();
}

/** A table draws only the rows in sight. Scrolls the one that is shown, from its top, until it has drawn `target`. */
export async function scrollTo(page: Page, target: Locator) {
  const scroller = page.locator('[role=tabpanel]:not([hidden]) .gn-scroller').first();
  await scroller.evaluate((part) => { part.scrollTop = 0; });
  await expect(async () => {
    if (await target.count()) return;
    // From the end it starts over: a table that was slow to draw may have been passed.
    await scroller.evaluate((part) => { part.scrollTop = part.scrollTop + part.clientHeight >= part.scrollHeight - 1 ? 0 : part.scrollTop + part.clientHeight / 2; });
    await expect(target).toBeAttached({ timeout: 250 });
  }).toPass({ intervals: [50] });
  await target.scrollIntoViewIfNeeded();
}
