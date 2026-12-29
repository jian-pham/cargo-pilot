import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { type BrowserContext, expect, type Locator, type Page } from '@playwright/test';

/** The container of the database server, when the tests run against the real backend. Without it the mock answers, which opens no database. */
const CONTAINER = process.env.SYSTEM_DB_CONTAINER;
/** The database server as the backend sees it. */
export const DB_HOST = CONTAINER ? 'db' : 'postgres';
export const DB_PASSWORD = 'secret';
export const CODE_IN_USE = 'This conflicts with existing data, such as a code already in use.';

/** Makes an empty database and its owner of the same name, as an operator does before a tenant is activated. */
export function createDatabase(name: string) {
  if (!CONTAINER) return;
  const run = (sql: string) => execFileSync('docker', ['exec', CONTAINER, 'psql', '-U', 'cargopilot', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', sql]);
  run(`CREATE ROLE "${name}" LOGIN PASSWORD '${DB_PASSWORD}'`);
  run(`CREATE DATABASE "${name}" OWNER "${name}"`);
}

const tokens = new WeakMap<Page, Promise<string>>();
async function tokenOf(page: Page): Promise<string> {
  const answer = await page.request.post('/api/system/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } });
  return (await answer.json()).data.accessToken;
}

/** Prepares and checks records past the screen, with a session of its own: one for a test, because a sign-in is slow on purpose. */
export async function call(page: Page, method: 'get' | 'post' | 'put' | 'delete', path: string, data?: object) {
  const token = tokens.get(page) ?? tokenOf(page);
  tokens.set(page, token);
  const answer = await page.request[method](`/api/system${path}`, { data, headers: { Authorization: `Bearer ${await token}`, 'Idempotency-Key': randomUUID() } });
  expect(answer.ok(), await answer.text()).toBe(true);
  return answer.status() === 204 ? undefined : (await answer.json()).data;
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

/** Signs in and lands on `path`. */
export async function open(page: Page, path = '/system/en/tenants') {
  await page.goto(`/system/login?redirect=${encodeURIComponent(path)}`);
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(path);
  await expect(page.getByTestId('account-menu')).toBeVisible();
}

/** Another administrator at the customers, for what stays with the account: other tests need sysadmin as the product is. `page` makes the account. */
export async function signInAsSomebodyNew(page: Page, context: BrowserContext, displayName: string) {
  const password = 'correct horse battery';
  const loginId = uniqueCode('k');
  const { link } = await call(page, 'post', '/administrators', { loginId, displayName });
  await page.goto(`/system/password#${link.split('#')[1]}`);
  await page.getByTestId('field-password').fill(password);
  await page.getByTestId('field-repeated').fill(password);
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Your password is set.')).toBeVisible();

  const mine = await context.newPage();
  await mine.goto('/system/login?redirect=/system/en/customers');
  await mine.getByTestId('field-loginId').fill(loginId);
  await mine.getByTestId('field-password').fill(password);
  await mine.getByTestId('action-submit').click();
  await expect(mine.getByTestId('account-menu')).toContainText(displayName);
  return mine;
}

/** An entry of the menu of a row. The menu belongs to gridnova, which knows no `data-testid`. */
export const rowEntry = (page: Page, entry: string) => page.locator(`[data-id="action-row-${entry}"]`);

/** Opens the menu of a row with a right click on its first cell, which an open record does not cover. */
export async function openMenu(page: Page, row: Locator) {
  await row.first().getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menu')).toBeVisible();
}

/** The row of a list, by what the screen names as its key. */
export const row = (page: Page, key: string) => page.locator(`.gn-pane-center [data-row-id="${key}"]`);

/** Takes an entry of the menu of that row. */
export async function openRow(page: Page, key: string, entry = 'detail') {
  await openMenu(page, row(page, key));
  await rowEntry(page, entry).click();
}

/** The record that is open over its list. */
export const panel = (page: Page) => page.getByTestId('record-panel');

export const uniqueCode = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** A free code of a program in that group. */
export const programCode = (group = 'MDM_CMP') => `${group}_${Array.from({ length: 3 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('')}`.replace(/_NEW$/, '_NEX');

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

/** In a table whose cells are edited one by one (ADR 0030): a cell by the key of its column, and the editor that is open. */
export const cell = (page: Page, key: string, column: string) => row(page, key).locator(`[data-col-id="${column}"]`);
export const cellEditor = (page: Page, column: string) => page.locator('.gn-cell-editing').getByLabel(column, { exact: true });
/** The cell that the keyboard is on after "New". It is chosen, not opened: typing opens it. */
export async function expectChosen(page: Page, key: string, column: string) {
  await expect(cell(page, key, column)).toHaveClass(/gn-cell-focus/);
  await expect(page.locator('.gn-editor')).toHaveCount(0);
}
/** Replaces what stands in a cell. */
export async function typeInto(page: Page, key: string, column: string, text: string) {
  await cell(page, key, column).click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(cell(page, key, column)).toHaveText(text);
}

/** Sends what waits in the table, and waits until nothing does. */
export async function saveTable(page: Page) {
  await page.getByTestId('action-table-save').filter({ visible: true }).click();
  await confirmSave(page);
  await expect(page.getByTestId('action-table-save').filter({ visible: true })).toHaveText('Save');
  await expect(page.getByTestId('action-table-discard').filter({ visible: true })).toBeDisabled();
}

/** Answers the question that comes before every save (`form.Frame`, `useTableEditing`). One with a message of its own is answered where it is tested. */
export async function confirmSave(page: Page) {
  await page.getByRole('alertdialog').filter({ visible: true }).getByTestId('action-confirm').click();
}
