import { expect, type Page, test } from '@playwright/test';
import { confirmSave, openRow, openScreen, panel, scrollTo, search, signIn } from './session';

const unique = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
/** The panel of the open tab. The others stay in the page, hidden. */
const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');

async function administrator(page: Page) {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
}

async function choose(page: Page, field: string, typed: string, name: string) {
  await shown(page).getByTestId(field).fill(typed);
  await page.getByRole('option', { name }).click();
}

const newRecord = (page: Page) => shown(page).getByRole('button', { name: 'New', exact: true }).click();
const save = (page: Page) => shown(page).getByTestId('action-submit').click();

test('users AC-1, AC-3, AC-4: an office, a role and a user are made on the screens, and the user works with them', async ({ page, browser }) => {
  const code = unique('E2E-').toUpperCase().slice(0, 20);
  const login = unique('e2e-');
  await administrator(page);

  await openScreen(page, 'ADM_ORG_OFC', 'ADM');
  await newRecord(page);
  await shown(page).getByTestId('field-code').fill(code);
  await shown(page).getByTestId('field-name').fill(`Office ${code}`);
  await choose(page, 'field-timeZone', 'vancou', 'America/Vancouver');
  await expect(shown(page).getByTestId('time-there')).toContainText(/\d\d:\d\d/);
  await save(page);
  await confirmSave(page);
  await expect(page).toHaveURL(/offices\?open=\d+$/);
  await expect(shown(page).getByRole('heading', { name: code })).toBeVisible();

  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await newRecord(page);
  await shown(page).getByTestId('field-code').fill(code);
  await shown(page).getByTestId('field-name').fill(`Role ${code}`);
  // Roles, rule 5: saving includes opening the screen.
  await shown(page).getByTestId('right-partner:write').click();
  await expect(shown(page).getByTestId('right-partner:read')).toBeChecked();
  await save(page);
  await confirmSave(page);
  await expect(page).toHaveURL(/roles\/\d+$/);

  await openScreen(page, 'ADM_ORG_USR', 'ADM');
  await expect(shown(page).getByTestId('user-limit')).toHaveText(/^\d+ of 50 active users$/);
  await newRecord(page);
  await save(page);
  await expect(shown(page).getByText('Required')).toHaveCount(5);
  await shown(page).getByTestId('field-loginId').fill(login);
  await shown(page).getByTestId('field-displayName').fill('Nora New');
  await shown(page).getByTestId('field-email').fill('nora@example.com');
  await choose(page, 'field-office', code, `Office ${code}`);
  await shown(page).getByTestId(`field-roles-${code}`).click();
  await save(page);
  await confirmSave(page);
  const link = await shown(page).getByTestId('link').inputValue();
  expect(link).toContain('/password#acme.');
  await expect(page).toHaveURL(/users\?open=\d+$/);

  const nora = await (await browser.newContext()).newPage();
  await nora.goto(link);
  await expect(nora).toHaveURL(/\/password$/);
  await nora.getByLabel('New password', { exact: true }).fill('a long password');
  await nora.getByLabel('New password again').fill('a long password');
  await nora.getByRole('button', { name: 'Set the password' }).click();
  await nora.getByTestId('link-sign-in').click();
  await signIn(nora, 'acme', login, 'a long password');
  await expect(nora.getByTestId('area-ADM')).toHaveCount(0);
  await openScreen(nora, 'MDM_CMP_PTN');
  await expect(nora.getByRole('button', { name: 'New', exact: true })).toBeVisible();

  const again = await (await browser.newContext()).newPage();
  await again.goto(link);
  await again.getByLabel('New password', { exact: true }).fill('another password');
  await again.getByLabel('New password again').fill('another password');
  await again.getByRole('button', { name: 'Set the password' }).click();
  await expect(again.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();

  // AC-4: somebody works in this office.
  await page.getByRole('tab', { name: 'Offices' }).click();
  await panel(page).getByTestId('view-users').click();
  await expect(panel(page).getByRole('link', { name: login })).toBeVisible();
  await panel(page).getByTestId('view-details').click();
  await panel(page).getByTestId('action-edit').click();
  await shown(page).getByTestId('field-active').click();
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText('This office still has active users (1). Move them to another office first.')).toBeVisible();

  // AC-3. The form is loaded anew: choosing the password was a change of the user.
  await panel(page).getByTestId('action-cancel-edit').click();
  await panel(page).getByTestId('view-users').click();
  await panel(page).getByRole('link', { name: login }).click();
  await expect(page.getByTestId('tab-ADM_ORG_USR')).toHaveAttribute('aria-selected', 'true');
  await panel(page).getByTestId('action-edit').click();
  await shown(page).getByTestId('field-active').click();
  await save(page);
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Inactive', { exact: true })).toBeVisible();
  await expect(shown(page).getByTestId('action-password-link')).toHaveCount(0);
  await nora.getByRole('searchbox').fill('blue');
  await nora.getByRole('searchbox').press('Enter');
  await expect(nora).toHaveURL(/\/login/);
});

test('roles AC-9: a role is copied, changed, and deleted', async ({ page }) => {
  const code = unique('E2E-').toUpperCase();
  await administrator(page);
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await openRow(page, 'ADMIN');
  await expect(shown(page).getByText('This role always has every right')).toBeVisible();
  await expect(shown(page).getByTestId('action-submit')).toHaveCount(0);
  await scrollTo(page, shown(page).getByTestId('right-user:write'));
  await expect(shown(page).getByTestId('right-user:write')).toBeChecked();
  await expect(shown(page).getByTestId('right-user:write')).toBeDisabled();

  await page.getByRole('tab', { name: 'Roles' }).click();
  await search(page, 'OPERATOR');
  await openRow(page, 'OPERATOR');
  await shown(page).getByTestId('action-copy-role').click();
  await expect(page).toHaveURL(/roles\/new\?from=\d+$/);
  await expect(shown(page).getByTestId('right-partner:write')).toBeChecked();
  await shown(page).getByTestId('field-code').fill(code);
  await shown(page).getByTestId('field-name').fill('Copied');
  // By keyboard, and opening the screen takes the rest of it along.
  await shown(page).getByTestId('right-partner:read').focus();
  await page.keyboard.press('Space');
  await expect(shown(page).getByTestId('right-partner:write')).not.toBeChecked();
  await scrollTo(page, shown(page).getByTestId('right-activity:read'));
  await shown(page).getByTestId('right-activity:read').click();
  await save(page);
  await confirmSave(page);
  await expect(page).toHaveURL(/roles\/\d+$/);

  // Name and rights are two calls; both arrive.
  await shown(page).getByTestId('field-name').fill('Renamed');
  await scrollTo(page, shown(page).getByTestId('right-office:read'));
  await shown(page).getByTestId('right-office:read').click();
  await save(page);
  // "Saved." still stands there from the first time.
  const both = page.waitForResponse((answer) => /\/api\/roles\/\d+\/controls$/.test(answer.url()) && answer.request().method() === 'PUT' && answer.ok());
  await confirmSave(page);
  await both;
  await expect(shown(page).getByText('Saved.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(shown(page).getByTestId('field-name')).toHaveValue('Renamed');
  await scrollTo(page, shown(page).getByTestId('right-office:read'));
  await expect(shown(page).getByTestId('right-office:read')).toBeChecked();
  await scrollTo(page, shown(page).getByTestId('right-activity:read'));
  await expect(shown(page).getByTestId('right-activity:read')).toBeChecked();
  await scrollTo(page, shown(page).getByTestId('right-partner:read'));
  await expect(shown(page).getByTestId('right-partner:read')).not.toBeChecked();

  await shown(page).getByTestId('action-delete').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL(/\/u\/0\/en\/roles(\?q=OPERATOR)?$/);
  await expect(page.getByRole('tab', { name: code })).toHaveCount(0);
  await page.getByRole('searchbox').fill(code);
  await page.getByRole('searchbox').press('Enter');
  await expect(shown(page).getByText(`No role matches “${code}”.`)).toBeVisible();
});

test('roles, rule 5: an area and a group are ticked at once, and the version of a colleague is loaded', async ({ page, context }) => {
  const code = unique('E2E-').toUpperCase();
  await administrator(page);
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await newRecord(page);
  await shown(page).getByTestId('field-code').fill(code);
  await shown(page).getByTestId('field-name').fill('Ticked');
  const area = shown(page).getByTestId('rights-ADM');
  const group = shown(page).getByTestId('rights-ADM_ORG');
  const write = shown(page).getByTestId('right-user:write');
  await expect(shown(page).getByRole('checkbox', { name: 'All rights in Administration' })).not.toBeChecked();
  await group.click();
  await expect(write).toBeChecked();
  await expect(shown(page).getByTestId('right-office:write')).toBeChecked();
  await expect(shown(page).getByTestId('right-option:read')).not.toBeChecked();
  await expect(area).toHaveAttribute('aria-checked', 'mixed');
  // By keyboard. Partly ticked becomes ticked, and ticked becomes empty.
  await area.focus();
  await page.keyboard.press('Space');
  await expect(area).toBeChecked();
  await expect(shown(page).getByTestId('right-option:write')).toBeChecked();
  await page.keyboard.press('Space');
  await expect(write).not.toBeChecked();
  await group.click();
  await shown(page).getByTestId('right-user:read').click();
  await expect(group).toHaveAttribute('aria-checked', 'mixed');
  await save(page);
  await confirmSave(page);
  await expect(page).toHaveURL(/roles\/\d+$/);
  await page.reload();
  await expect(group).toHaveAttribute('aria-checked', 'mixed');
  await expect(shown(page).getByTestId('right-office:write')).toBeChecked();
  await expect(write).not.toBeChecked();

  const colleague = await context.newPage();
  await colleague.goto(page.url());
  await shown(colleague).getByTestId('field-name').fill('By a colleague');
  await save(colleague);
  await confirmSave(colleague);
  await expect(shown(colleague).getByText('Saved.', { exact: true })).toBeVisible();
  await area.click();
  await save(page);
  await confirmSave(page);
  await shown(page).getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(shown(page).getByTestId('field-name')).toHaveValue('By a colleague');
  await expect(area).toHaveAttribute('aria-checked', 'mixed');
  await area.click();
  await save(page);
  await confirmSave(page);
  await expect(shown(page).getByText('Saved.', { exact: true })).toBeVisible();
  await shown(page).getByTestId('action-delete').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByRole('tab', { name: code })).toHaveCount(0);
});

test('offices: another time zone is asked about first, and in Vietnamese the screens are complete', async ({ page }) => {
  const code = unique('E2E-').toUpperCase().slice(0, 20);
  await administrator(page);
  await openScreen(page, 'ADM_ORG_OFC', 'ADM');
  await newRecord(page);
  await shown(page).getByTestId('field-code').fill(code);
  await shown(page).getByTestId('field-name').fill('Moves');
  await choose(page, 'field-timeZone', 'Toronto', 'America/Toronto');
  await save(page);
  await confirmSave(page);
  await expect(page).toHaveURL(/offices\?open=\d+$/);
  await panel(page).getByTestId('action-edit').click();
  await choose(page, 'field-timeZone', 'Halifax', 'America/Halifax');
  await save(page);
  await page.getByTestId('action-cancel').click();
  await panel(page).getByTestId('action-cancel-edit').click();
  await expect(panel(page)).toContainText('America/Toronto');
  await panel(page).getByTestId('action-edit').click();
  await choose(page, 'field-timeZone', 'Halifax', 'America/Halifax');
  await save(page);
  await page.getByTestId('action-confirm').click();
  await expect(shown(page).getByText('Saved.', { exact: true })).toBeVisible();

  for (const [screen, heading] of [['ADM_ORG_OFC', 'Múi giờ'], ['ADM_ORG_USR', 'Tên đăng nhập'], ['ADM_ORG_ROL', 'Loại']]) {
    await page.goto(`/u/0/vi/${screen}`);
    await expect(shown(page).getByText(heading!, { exact: true })).toBeVisible();
  }
});
