import { expect, type Page, test } from '@playwright/test';
import { panel, signIn } from './session';

/** The menu of a row lies under the open record, where only the keys reach it. */
async function openWithKeys(page: Page, code: string) {
  const key = await page.getByRole('row').filter({ hasText: code }).first().getAttribute('data-row-id');
  await page.locator(`[data-row-id="${key}"]`).getByTestId('row-actions').press('Enter');
  await page.getByTestId('action-row-view').press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'ops');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
});

test('two new records are open at once, each with its own text', async ({ page }) => {
  await page.goto('/login?add=1&redirect=/ADM_ORG_ROL');
  await signIn(page, 'acme', 'admin');
  const list = page.getByTestId('tab-ADM_ORG_ROL');
  // By role, because the hidden tab holds the same field.
  const name = page.getByRole('textbox', { name: 'Name' });
  const add = page.getByTestId('action-new');
  await add.click();
  await expect(page).toHaveURL(/ADM_ORG_ROL_new$/);
  // Nothing is typed in it yet, so "New" leads back to it.
  await list.click();
  await add.click();
  await expect(page).toHaveURL(/ADM_ORG_ROL_new$/);
  await name.fill('First');
  await list.click();
  await add.click();
  await expect(page).toHaveURL(/ADM_ORG_ROL_new\?i=2$/);
  await expect(name).toHaveValue('');
  await name.fill('Second');
  await page.getByTestId('tab-ADM_ORG_ROL_new').click();
  await expect(name).toHaveValue('First');
  await page.goBack();
  await expect(name).toHaveValue('Second');
  await expect(page.getByRole('tab')).toHaveCount(3);
});

test('another record beside the list is asked about first when something is not saved', async ({ page }) => {
  await page.getByTestId('action-new').click();
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN?open=new');
  const name = panel(page).getByLabel('Name');
  await name.fill('Do not lose me');
  await openWithKeys(page, 'BLUEOCEAN');
  await page.getByTestId('action-cancel').click();
  await expect(name).toHaveValue('Do not lose me');
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN?open=new');
  // Back leaves it too. The first step is the address of the row, which was put back.
  await page.goBack();
  await page.goBack();
  await page.getByTestId('action-cancel').click();
  await expect(name).toHaveValue('Do not lose me');
  await openWithKeys(page, 'BLUEOCEAN');
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByRole('heading', { name: 'BLUEOCEAN' })).toBeVisible();
  await expect(name).toHaveCount(0);

  await panel(page).getByTestId('action-edit').click();
  await name.fill('Also mine');
  await panel(page).getByTestId('view-history').click();
  await panel(page).getByTestId('view-details').click();
  await expect(name).toHaveValue('Also mine');
  await panel(page).getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
});

test('closing a tab asks first when something is not saved', async ({ page }) => {
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('Do not lose me');
  await page.getByRole('button', { name: 'Close Trade partners' }).click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByLabel('Name')).toHaveValue('Do not lose me');
  await page.getByRole('button', { name: 'Close Trade partners' }).click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toHaveCount(0);
  await expect(page).toHaveURL('/u/0/en');
});

test('leaving the page asks first, but not after the text is put back', async ({ page }) => {
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('x');
  let asked = 0;
  page.on('dialog', async (dialog) => { asked++; await dialog.accept(); });
  await page.reload();
  expect(asked).toBe(1);
  await page.getByLabel('Name').fill('x');
  await page.getByLabel('Name').fill('');
  await page.reload();
  expect(asked).toBe(1);
});

test('signing out asks once when something is not saved', async ({ page }) => {
  page.on('dialog', () => { throw new Error('the browser asked as well'); });
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('x');
  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-sign-out').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByLabel('Name')).toHaveValue('x');
  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-sign-out').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByText('acme / ops · Signed out')).toBeVisible();

  await page.getByRole('button', { name: 'Remove acme / ops from this list' }).click();
  await expect(page.getByLabel('Company')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Company')).toBeVisible();
});

test('a refusal shows the text of the backend', async ({ page }) => {
  await page.getByTestId('action-new').click();
  await page.getByLabel('Code').fill('BLUEOCEAN');
  await page.getByLabel('Name').fill('Taken');
  const [answer] = await Promise.all([page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/api/partners')), page.getByTestId('action-submit').click()]);
  expect(answer.status()).toBe(409);
  const { message } = (await answer.json()) as { message: string };
  await expect(page.getByRole('alert').filter({ hasText: message })).toBeVisible();
  await page.route('**/api/partners', (route) => route.abort());
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('The server does not answer.')).toBeVisible();
});
