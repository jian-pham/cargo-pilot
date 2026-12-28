import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { confirmSave, openMenu, openRow, openScreen, panel, rowEntry, search, signIn } from './session';

/** AC numbers: app-document/01-business/tenant-options.md. In globex, because a company's options change the lists of every test in it. */
test.describe.configure({ mode: 'serial' });

const saved = (page: Page, method: string) => page.waitForResponse((answer) => answer.url().includes('/api/options/') && answer.request().method() === method && answer.ok());

async function choose(page: Page, option: string, entry: string | RegExp, method: string) {
  const done = saved(page, method);
  await page.getByTestId(option).click();
  await page.getByRole('option', { name: entry, exact: typeof entry === 'string' }).click();
  await done;
}

/** How many rows the next page of partners was asked to have. */
async function rowsOfNextPage(page: Page) {
  const answer = page.waitForResponse((response) => /\/api\/partners\?.*page=1/.test(response.url()) && response.ok());
  await page.getByTestId('action-next').click();
  return ((await (await answer).json()) as { meta: { size: number } }).meta.size;
}

test('ac3 ac11 an administrator sets the rows of all lists, and others for one of them', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  const all = page.getByTestId('option-page-size-block:list');
  const partners = page.getByTestId('option-page-size-MDM_CMP_PTN');
  await expect(all).toBeVisible();
  await page.getByTestId('screens-page-size').click();
  // An earlier run may have been stopped halfway.
  if (!/As above/.test(await partners.innerText())) await choose(page, 'option-page-size-MDM_CMP_PTN', /As above/, 'DELETE');
  if (!/Default/.test(await all.innerText())) await choose(page, 'option-page-size-block:list', /Default/, 'DELETE');

  await choose(page, 'option-page-size-block:list', '20', 'PUT');
  await expect(all).toHaveText(/^20\D*$/);
  await expect(partners).toContainText('As above (20)');
  await openScreen(page, 'MDM_CMP_PTN');
  expect(await rowsOfNextPage(page)).toBe(20);

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await choose(page, 'option-page-size-MDM_CMP_PTN', '100', 'PUT');
  await expect(page.getByTestId('screens-page-size')).toContainText('1 differs');
  await page.reload();
  await expect(all).toHaveText(/^20\D*$/);
  await page.getByTestId('screens-page-size').click();
  await expect(partners).toHaveText(/^100\D*$/);

  await choose(page, 'option-page-size-MDM_CMP_PTN', /As above/, 'DELETE');
  await choose(page, 'option-page-size-block:list', /Default/, 'DELETE');
  await expect(partners).toContainText('As above (50)');
});

test('ac10 a downloaded file is changed, compared and loaded, and a wrong one changes nothing', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  const all = page.getByTestId('option-page-size-block:list');
  await expect(all).toBeVisible();
  // The job looks once when the application starts, so a new database has one as well.
  await expect(page.getByRole('gridcell', { name: /^Week from/ }).first()).toBeVisible();

  const waiting = page.waitForEvent('download');
  await page.getByTestId('action-download').click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^options-globex-\d+\.json$/);
  const file = JSON.parse(await readFile(await download.path(), 'utf8')) as { tenant: string; sections: Record<string, unknown> };
  const load = (content: object) => page.getByTestId('option-file').setInputFiles({ name: 'changed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) });
  const dialog = page.getByRole('dialog');

  await load({ ...file, sections: { 'block:list': { 'page-size': { value: 33 } } } });
  await expect(dialog.getByText(/block:list\.page-size/)).toBeVisible();
  await expect(dialog.getByTestId('action-confirm-load')).toHaveCount(0);
  await dialog.getByTestId('action-cancel').click();

  await load({ ...file, tenant: 'acme' });
  await expect(dialog.getByText(/belongs to the company acme/)).toBeVisible();
  await dialog.getByTestId('action-cancel').click();

  // Two values that cannot both be there already, whatever an earlier run left.
  const value = /^20\D*$/.test(await all.innerText()) ? 100 : 20;
  await load({ ...file, sections: { 'block:list': { 'page-size': { value } } } });
  await expect(dialog.getByTestId('differences')).toContainText(`then: ${value}`);
  await expect(dialog.getByTestId('action-download-current')).toBeVisible();
  await dialog.getByTestId('action-confirm-load').click();
  await expect(dialog).toHaveCount(0);
  await expect(all).toHaveText(new RegExp(`^${value}\\D*$`));

  // AC-9: the backup was made before that. The newest stands first, and there is one more with each week.
  await openMenu(page, page.getByRole('row').filter({ hasText: 'Week from' }).first());
  await rowEntry(page, 'detail').click();
  const panel = page.getByTestId('record-panel');
  await expect(panel.getByTestId('differences')).toContainText(`Now: ${value}`);
  await panel.getByTestId('action-restore').click();
  await expect(panel).toHaveCount(0);
  await expect(all).not.toHaveText(new RegExp(`^${value}\\D*$`));
});

/** Lets an option follow the product, whatever an earlier run left. */
async function reset(page: Page, option: string) {
  if (!/Default/.test(await page.getByTestId(option).innerText())) await choose(page, option, /Default/, 'DELETE');
}

test('ac3 ac14 a company requires one field of a form and hides another, and an open form stays as it is', async ({ page }) => {
  const [taxId, email] = ['option-field.taxId.use-MDM_CMP_PTN', 'option-field.email.use-MDM_CMP_PTN'];
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  await expect(page.getByTestId(taxId)).toBeVisible();
  await reset(page, taxId);
  await reset(page, email);

  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  const code = `OPT-${Date.now().toString(36).toUpperCase()}`;
  await panel(page).getByTestId('field-code').fill(code);
  await panel(page).getByTestId('field-name').fill('Partner of the options test');
  await panel(page).getByTestId('field-email').fill('kept@example.com');

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await choose(page, taxId, 'Required', 'PUT');
  await choose(page, email, 'Hidden', 'PUT');

  // AC-14: what is being typed stays as it was, but the backend goes by what counts now.
  await page.getByTestId('tab-MDM_CMP_PTN').click();
  await expect(panel(page).getByTestId('field-email')).toHaveValue('kept@example.com');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByTestId('field-taxId')).toHaveAttribute('aria-invalid', 'true');
  await panel(page).getByTestId('field-taxId').fill('T1');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.')).toBeVisible();
  await expect(panel(page)).toContainText('T1');
  await expect(panel(page)).not.toContainText('kept@example.com');

  // A form opened now asks for the one and does not show the other, whose value stays.
  await panel(page).getByTestId('action-edit').click();
  await expect(panel(page).getByTestId('field-taxId')).toHaveValue('T1');
  await expect(panel(page).getByTestId('field-email')).toHaveCount(0);
  await panel(page).getByTestId('field-taxId').fill('');
  await panel(page).getByTestId('action-submit').click();
  await expect(panel(page).getByTestId('field-taxId')).toHaveAccessibleDescription('Required');
  await panel(page).getByTestId('field-taxId').fill('T2');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.')).toBeVisible();

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await reset(page, taxId);
  await reset(page, email);
  await page.goto('/u/0/en/MDM_CMP_PTN');
  await search(page, code);
  await openRow(page, code);
  await expect(panel(page)).toContainText('kept@example.com');
  await expect(panel(page)).toContainText('T2');
});

test('ac3 a new location starts with the country that the company offers first', async ({ page }) => {
  const country = page.getByTestId('option-field.country.initial-MDM_LOC_LCN');
  const offer = async (text: string, entry: RegExp, method: string) => {
    const done = saved(page, method);
    await country.fill(text);
    await page.getByRole('option', { name: entry }).click();
    await done;
  };
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  await expect(country).toBeVisible();
  // An earlier run may have been stopped halfway.
  if (!/Default/.test(await country.inputValue())) await offer('Default', /^Default/, 'DELETE');
  await offer('Singap', /Singapore/, 'PUT');
  await expect(country).toHaveValue('Singapore (SG)');

  await openScreen(page, 'MDM_LOC_LCN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(panel(page).getByTestId('field-country')).toHaveValue('Singapore (SG)');
  await expect(panel(page).getByTestId('field-timeZone')).toHaveValue('Asia/Singapore');
  // The country of a code goes before the offered one, and takes the time zone along.
  await panel(page).getByTestId('field-code').fill('VNSGN');
  await expect(panel(page).getByTestId('field-country')).toHaveValue('Vietnam (VN)');
  await expect(panel(page).getByTestId('field-timeZone')).toHaveValue('Asia/Ho_Chi_Minh');

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await offer('Default', /^Default/, 'DELETE');
  await expect(country).toHaveValue('Default (nothing)');
});
