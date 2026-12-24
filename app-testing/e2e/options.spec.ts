import { expect, type Page, test } from '@playwright/test';
import { openScreen, signIn } from './session';

/** AC numbers: app-document/01-business/tenant-options.md. In globex, because a company's options change the lists of every test in it. */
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
