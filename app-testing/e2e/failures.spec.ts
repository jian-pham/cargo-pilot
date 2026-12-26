import { expect, test } from '@playwright/test';
import { confirmSave, signIn } from './session';

test('409: a record that somebody else saved first is loaded again, after a question', async ({ page, context }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill(`E2E-${Date.now().toString(36)}`);
  await page.getByLabel('Name').fill('First');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page).toHaveURL(/MDM_CMP_PTN\?open=\d+$/);
  await page.getByTestId('action-edit').click();

  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByTestId('action-edit').click();
  await other.getByLabel('Name').fill('By somebody else');
  await other.getByTestId('action-submit').click();
  await confirmSave(other);
  await expect(other.getByText('Saved.')).toBeVisible();

  await page.getByLabel('Name').fill('Mine');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByTestId('status-code')).toHaveText('409');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByLabel('Name')).toHaveValue('Mine');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByLabel('Name')).toHaveValue('By somebody else');

  await page.getByLabel('Name').fill('Mine again');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.')).toBeVisible();
});

test('404: a record that does not exist says so in its panel, with a way home', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=99999999')}`);
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('record-missing')).toBeVisible();
  await expect(page.getByTestId('status-code')).toHaveText('404');
  await page.getByTestId('action-home').click();
  await expect(page).toHaveURL('/u/0/en');
});

test('401: when the session ends, the sign-in page says why and leads back', async ({ page, context }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await context.clearCookies({ name: 'cp_access_0' });
  await page.evaluate(() => {
    const key = 'cargo-pilot.accounts';
    const accounts = JSON.parse(localStorage.getItem(key)!) as object[];
    localStorage.setItem(key, JSON.stringify(accounts.map((account) => ({ ...account, refreshToken: 'over' }))));
  });
  await page.getByRole('searchbox').fill('blue');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByText('Your session has ended')).toBeVisible();
  await expect(page.getByTestId('status-code')).toHaveText('401');
  await page.getByTestId('account-acme-viewer').click();
  await page.getByLabel('Password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(/\/u\/0\/en\/MDM_CMP_PTN/);
});
