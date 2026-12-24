import { execFileSync } from 'node:child_process';
import { expect, type Locator, type Page } from '@playwright/test';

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

/** Prepares and checks records past the screen, with a session of its own. */
export async function call(page: Page, method: 'get' | 'post', path: string, data?: object) {
  const system = '/api/system';
  const { data: { accessToken } } = await (await page.request.post(`${system}/auth/login`, { data: { loginId: 'sysadmin', password: 'cargopilot' } })).json();
  const answer = await page.request[method](system + path, { data, headers: { Authorization: `Bearer ${accessToken}` } });
  expect(answer.ok(), await answer.text()).toBe(true);
  return (await answer.json()).data;
}

/** The sign-in page forgets text that was typed before its scripts ran, and its button is off until then. */
export const scriptsReady = (page: Page) => expect(page.getByTestId('action-submit')).toBeEnabled();

/** Signs in and lands on `path`. */
export async function open(page: Page, path = '/system/en/tenants') {
  await page.goto(`/system/login?redirect=${encodeURIComponent(path)}`);
  await scriptsReady(page);
  await page.getByTestId('field-loginId').fill('sysadmin');
  await page.getByTestId('field-password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(path);
  await expect(page.getByTestId('account-menu')).toBeVisible();
}

/** The row of a list, by what the screen names as its key. */
export const row = (page: Page, key: string) => page.locator(`[data-row-id="${key}"]`);

/** The record that is open over its list. */
export const panel = (page: Page) => page.getByTestId('record-panel');

export const uniqueCode = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Takes an entry of a shared select. Its list opens in the page, not in the browser. */
export async function choose(page: Page, select: Locator, entry: string) {
  await select.click();
  await page.getByRole('option', { name: entry, exact: true }).click();
}
