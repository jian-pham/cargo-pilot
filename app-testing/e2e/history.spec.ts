import { expect, type Page, test } from '@playwright/test';
import { openMenu, openScreen, panel, signIn } from './session';

const uniqueCode = () => `HIS-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

/** Leaves the panel of the new record open, to read. */
async function newPartner(page: Page, code: string) {
  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('First name');
  await page.getByLabel('Email').fill('old@example.com');
  await save(page);
  await expect(page).toHaveURL(/MDM_CMP_PTN\?open=\d+$/);
}

const edit = (page: Page) => page.getByTestId('action-edit').click();

async function save(page: Page) {
  const answer = page.waitForResponse((r) => r.url().includes('/api/partners') && r.request().method() !== 'GET');
  await page.getByRole('button', { name: 'Save' }).click();
  return (await answer).status();
}

test('AC-1, AC-5: the history of a partner says who changed what, when, on which screen and by which API', async ({ page }) => {
  const code = uniqueCode();
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
  await newPartner(page, code);
  await edit(page);
  await page.getByLabel('Email').fill('new@example.com');
  await page.getByRole('checkbox', { name: 'Active' }).click();
  expect(await save(page)).toBe(200);

  await page.getByTestId('view-history').click();
  const lines = panel(page).locator('ol > li');
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).toContainText('Changed');
  await expect(lines.nth(0)).toContainText('Trade partners');
  await expect(lines.nth(0)).toContainText('PUT /api/partners/{id}');
  await expect(lines.nth(0)).toContainText(/\d\d\/\d\d\/\d{4} \d\d:\d\d:\d\d \(America\/Toronto\)/);
  await expect(panel(page).getByTestId('change-email')).toHaveText('Email: old@example.com → new@example.com');
  await expect(panel(page).getByTestId('change-email').locator('del')).toHaveText('old@example.com');
  await expect(panel(page).getByTestId('change-active')).toHaveText('Active: Yes → No');
  await expect(lines.nth(1)).toContainText('Created');

  // A later save is there when the history is opened again. It is changed in the details, whose button is not among those of the history.
  await expect(page.getByTestId('action-edit')).toBeHidden();
  await page.getByTestId('view-details').click();
  await edit(page);
  await page.getByLabel('Name').fill('Second name');
  await save(page);
  await page.getByTestId('view-history').click();
  await expect(lines).toHaveCount(3);

  // AC-5: a reader of another office sees the same change on their own clock.
  const path = page.url().split('/').at(-1);
  await page.goto(`/login?add=1&redirect=${encodeURIComponent(`/${path}`)}`);
  await signIn(page, 'acme', 'admin');
  await page.getByTestId('view-history').click();
  await expect(lines.nth(0)).toContainText('(Asia/Ho_Chi_Minh)');
});

test('AC-2: a refused save is among the actions with its reason, and changed nothing', async ({ page, context }) => {
  const code = uniqueCode();
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await newPartner(page, code);
  const other = await context.newPage();
  await other.goto(page.url());
  await edit(page);
  await edit(other);
  await other.getByLabel('Name').fill('From the other window');
  expect(await save(other)).toBe(200);
  await page.getByLabel('Name').fill('Too late');
  expect(await save(page)).toBe(409);

  await page.goto('/u/0/en');
  await openScreen(page, 'ADM_LOG_ACT', 'ADM');
  await expect(page).toHaveURL('/u/0/en/ADM_LOG_ACT');
  await page.getByLabel('Login ID').fill('admin');
  await page.getByLabel('Result').click();
  await page.getByRole('option', { name: 'Refused' }).click();
  await page.getByTestId('action-search').click();
  await expect(page).toHaveURL('/u/0/en/ADM_LOG_ACT?loginId=admin&result=refused');
  const refused = page.getByRole('row').filter({ hasText: 'changed by somebody else' }).first();
  await expect(refused).toContainText('Trade partners');
  await openMenu(page, refused);
  await page.getByTestId('action-row-view').click();
  await expect(panel(page)).toContainText('Refused: changed by somebody else');
  await expect(panel(page)).toContainText('PUT /api/partners/{id}');
  await expect(panel(page)).toContainText('This action changed no data.');
  await expect(panel(page).getByLabel('Trace ID')).not.toHaveValue('');

  // The address names the open action, and Back leads to it from another one.
  await expect(page).toHaveURL(/&open=\d+$/);
  const first = page.url();
  await openMenu(page, page.locator('[data-row-id]').last());
  await page.getByTestId('action-row-view').click();
  await expect(page).toHaveURL(/&open=\d+$/);
  await expect(page).not.toHaveURL(first);
  await expect(panel(page)).toBeVisible();
  // The other one was closed in between, which is a step of its own.
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(first);
  await page.reload();
  await expect(panel(page)).toContainText('PUT /api/partners/{id}');
  await panel(page).getByTestId('action-close-panel').click();
  await expect(panel(page)).toBeHidden();
  await expect(page).toHaveURL('/u/0/en/ADM_LOG_ACT?loginId=admin&result=refused');
});

test('the filters of the actions stay in the address, and an action shows its changes', async ({ page }) => {
  const code = uniqueCode();
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await newPartner(page, code);
  await edit(page);
  await page.getByLabel('Email').fill('new@example.com');
  await save(page);
  await page.goto('/u/0/en/ADM_LOG_ACT?from=2020-01-31&loginId=admin&screen=MDM_CMP_PTN&action=SAVE&result=done');
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('31/01/2020');
  await expect(page.getByLabel('Action', { exact: true })).toContainText('Saved');
  await openMenu(page, page.getByRole('row').filter({ hasText: code }));
  await page.getByTestId('action-row-view').click();
  await expect(panel(page).getByTestId('change-email')).toHaveText('Email: old@example.com → new@example.com');
  await panel(page).getByTestId('action-close-panel').click();

  await page.getByLabel('To', { exact: true }).fill('31/02/2026');
  await page.getByTestId('action-search').click();
  await expect(page.getByLabel('To', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('To', { exact: true }).fill('01/02/2020');
  await page.getByTestId('action-search').click();
  await expect(page).toHaveURL(/&to=2020-02-01/);
  await expect(page.getByText('No action matches.')).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('To', { exact: true })).toHaveValue('');
  await expect(page.getByRole('row').filter({ hasText: code }).first()).toBeVisible();
  // A filter that was typed is nothing to save.
  await page.getByLabel('Login ID').fill('half');
  await page.keyboard.press('Alt+w');
  await expect(page.getByTestId('tab-ADM_LOG_ACT')).toHaveCount(0);
});

test('AC-9: without the right the screen is not in the menu and does not open', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('area-MDM')).toBeVisible();
  await expect(page.getByTestId('area-ADM')).toHaveCount(0);
  await page.goto('/u/0/en/ADM_LOG_ACT');
  await expect(page.getByText('You do not have access to this screen.')).toBeVisible();
});
