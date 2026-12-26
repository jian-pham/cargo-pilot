import { expect, type Page, test } from '@playwright/test';
import { choose, confirmSave, openRow, panel, signIn } from './session';

/** AC numbers: app-document/01-business/locations.md. */
const letters = (length: number) => Array.from({ length }, () => 'ABCDEFGHJKLMNPQRSTUVWYZ'[Math.floor(Math.random() * 23)]).join('');
const row = (page: Page, code: string) => page.getByRole('gridcell', { name: code, exact: true });

async function open(page: Page, user: string, search = '') {
  await page.goto(`/login?redirect=${encodeURIComponent(`/u/0/en/MDM_LOC_LCN${search}`)}`);
  await signIn(page, 'acme', user);
  await expect(page.getByTestId('search')).toBeVisible();
}

/** Saves the open form and answers the status. */
async function save(page: Page) {
  const answer = page.waitForResponse((r) => r.url().includes('/api/locations') && r.request().method() !== 'GET');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  return (await answer).status();
}

async function find(page: Page, text: string) {
  await page.getByTestId('search').fill(text);
  await page.getByTestId('search').press('Enter');
}

test('AC-1, AC-7, AC-11: an operator adds a seaport, moves its clock, and closes it', async ({ page }) => {
  const code = `VN${letters(3)}`;
  await open(page, 'ops');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByTestId('field-code').fill(code.toLowerCase());
  await expect(page.getByTestId('field-country')).toHaveValue('Vietnam (VN)');
  await expect(page.getByTestId('field-country')).toBeDisabled();
  await expect(page.getByTestId('field-timeZone')).toHaveValue('Asia/Ho_Chi_Minh');
  await expect(page.getByTestId('time-there')).toBeVisible();
  await page.getByTestId('field-name').fill('Port of a test');
  await page.getByTestId('field-kinds-SEAPORT').click();
  expect(await save(page)).toBe(201);
  await expect(panel(page)).toContainText('Vietnam');

  await find(page, code);
  await expect(page).toHaveURL(new RegExp(`q=${code}`));
  await openRow(page, code);
  await panel(page).getByTestId('action-edit').click();
  // Another time zone asks first (rule 7).
  await page.getByTestId('field-timeZone').fill('Bangkok');
  await page.getByRole('option', { name: 'Asia/Bangkok' }).click();
  await page.getByTestId('action-submit').click();
  await expect(page.getByRole('alertdialog')).toContainText('Change the time zone?');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByTestId('field-active').click();
  await page.getByTestId('action-submit').click();
  const changed = page.waitForResponse((r) => r.request().method() === 'PUT' && r.url().includes('/api/locations/'));
  await page.getByRole('alertdialog').getByRole('button', { name: 'Change the time zone' }).click();
  expect((await changed).status()).toBe(200);
  await expect(panel(page)).toContainText('Asia/Bangkok');

  await page.getByTestId('view-history').click();
  await expect(page.getByTestId('history')).toContainText('Asia/Ho_Chi_Minh');
  await expect(page.getByTestId('history')).toContainText('Asia/Bangkok');

  // What is closed is not among the active seaports, which is what a field for a port asks for.
  await page.getByTestId('action-close-panel').click();
  await choose(page, page.getByTestId('filter-kind'), 'Seaport');
  await expect(row(page, code)).toBeVisible();
  await choose(page, page.getByTestId('filter-active'), 'Active');
  await expect(page.getByText('No location matches.')).toBeVisible();
});

test('AC-5: a place of the company has no UN/LOCODE and is inland', async ({ page }) => {
  const code = `X-${letters(7)}`;
  await open(page, 'ops');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByTestId('field-kinds-SEAPORT').click();
  await page.getByTestId('field-code').fill('HAIPHONG');
  await page.getByTestId('action-submit').click();
  await expect(panel(page)).toContainText('Two letters of the country');
  await page.getByTestId('field-code').fill(code);
  await expect(page.getByTestId('field-kinds-INLAND')).toBeChecked();
  await expect(page.getByTestId('field-kinds-SEAPORT')).toHaveCount(0);
  await page.getByTestId('field-name').fill('Depot of a test');
  await page.getByTestId('field-country').fill('Singap');
  await page.getByRole('option', { name: 'Singapore (SG)' }).click();
  await expect(page.getByTestId('field-timeZone')).toHaveValue('Asia/Singapore');
  expect(await save(page)).toBe(201);
  await expect(panel(page)).toContainText('Singapore');
});

test('AC-8: the search and the filters stand in the address', async ({ page }) => {
  await open(page, 'viewer', '?q=haip&kind=AIRPORT');
  await expect(row(page, 'VNHPH')).toBeVisible();
  await expect(page.getByTestId('filter-kind')).toContainText('Airport');
  await choose(page, page.getByTestId('filter-kind'), 'Inland');
  await expect(page).toHaveURL(/kind=INLAND/);
  await expect(page.getByText('No location matches.')).toBeVisible();
  await page.goBack();
  await expect(row(page, 'VNHPH')).toBeVisible();
  await choose(page, page.getByTestId('filter-kind'), 'Any kind');
  await find(page, 'singapore');
  await expect(row(page, 'SGSIN')).toBeVisible();
  await expect(row(page, 'VNHPH')).toHaveCount(0);
});

test('AC-10: a viewer reads only', async ({ page }) => {
  await open(page, 'viewer', '?q=SGSIN');
  await expect(page.getByRole('button', { name: 'New', exact: true })).toHaveCount(0);
  await openRow(page, 'SGSIN');
  await expect(panel(page)).toContainText('Asia/Singapore');
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
});
