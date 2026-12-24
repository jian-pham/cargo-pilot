import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

const partners = (page: Page) => expect(page.getByRole('tab', { name: 'Trade partners', selected: true })).toBeVisible();

/** A user whom no other test uses: the keys stay with the account, and other tests press ours. */
test.beforeEach(async ({ page }) => {
  // By its address, because menu-management.spec.ts hides the screen from the menu of this company for a moment.
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'globex', 'ops');
  await partners(page);
  await openAll(page);
  const reset = page.getByTestId('action-reset-all');
  if (await reset.isEnabled()) await reset.click();
  await expect(reset).toBeDisabled();
});
test.describe.configure({ mode: 'serial' });

const openAll = async (page: Page) => {
  await page.getByTestId('account-menu').click();
  await page.getByTestId('action-shortcuts').click();
  await page.getByTestId('view-all').click();
  await expect(page.getByTestId('keys-list.new')).toBeVisible();
};
const saved = (page: Page) => page.waitForResponse((answer) => answer.url().endsWith('/api/settings/shortcuts') && answer.status() === 204);
const NEW = '/u/0/en/MDM_CMP_PTN?open=new';

test('other keys work at once, stay with the account, and can be given back', async ({ page }) => {
  const keys = page.getByTestId('keys-list.new');
  await expect(keys).toHaveText('Alt + N');
  // A click anywhere on the row.
  await page.getByTestId('shortcuts').getByText('New record', { exact: true }).click();
  await expect(keys).toHaveText('Press the keys…');
  await page.keyboard.press('q');
  await expect(page.getByText('Q cannot be used')).toBeVisible();
  await page.keyboard.press('Control+n');
  await expect(page.getByText('Ctrl + N cannot be used')).toBeVisible();
  // Escape leaves the question for keys, not the dialog.
  await page.keyboard.press('Escape');
  await expect(keys).toHaveText('Alt + N');
  await keys.click();
  const kept = saved(page);
  await page.keyboard.press('Alt+a');
  await expect(keys).toHaveText('Alt + A');
  await kept;
  await page.getByTestId('view-here').click();
  await expect(page.getByTestId('shortcuts')).toContainText('Alt + A');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('shortcuts')).toBeHidden();
  await page.keyboard.press('Alt+n');
  await expect(page).not.toHaveURL(NEW);
  await page.keyboard.press('Alt+a');
  await expect(page).toHaveURL(NEW);

  await page.goto('/u/0/en/MDM_CMP_PTN');
  await partners(page);
  await expect(page.getByTestId('action-new')).toBeVisible();
  await page.keyboard.press('Alt+a');
  await expect(page).toHaveURL(NEW);

  await openAll(page);
  const back = saved(page);
  await page.getByTestId('reset-list.new').click();
  await expect(keys).toHaveText('Alt + N');
  await expect(page.getByTestId('reset-list.new')).toHaveCount(0);
  await back;
});

test('keys in use are named before they are taken, and none are possible too', async ({ page }) => {
  const refresh = page.getByTestId('keys-tab.refresh');
  const close = page.getByTestId('keys-tab.close');
  const question = page.getByTestId('shortcut-question');
  await refresh.click();
  await page.keyboard.press('Alt+w');
  await expect(question).toContainText('Alt + W is already used by: Close the tab.');
  await page.getByTestId('action-leave-keys').click();
  await expect(refresh).toHaveText('Alt + R');
  await refresh.click();
  await page.keyboard.press('Alt+w');
  await page.getByTestId('action-take-keys').click();
  await expect(refresh).toHaveText('Alt + W');
  await expect(close).toHaveText('–');
  // Giving it back asks as well, because our keys are in use by now.
  await page.getByTestId('reset-tab.close').click();
  await expect(question).toContainText('Refresh the tab');
  await page.getByTestId('action-leave-keys').click();

  const search = page.getByTestId('keys-menu.search');
  await search.click();
  await page.keyboard.press('Delete');
  await expect(search).toHaveText('–');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Alt+w');
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toBeVisible();
  await expect(page.getByTestId('menu-search')).toBeHidden();
});

test('actions are found by name and by keys', async ({ page }) => {
  const list = page.getByTestId('shortcuts');
  await page.getByTestId('shortcut-search').fill('tab');
  await expect(list.getByTestId(/^keys-/)).toHaveCount(4);
  await page.getByTestId('shortcut-search').fill('');
  await page.getByTestId('action-search-keys').click();
  await page.keyboard.press('Alt+r');
  await expect(list.getByTestId(/^keys-/)).toHaveCount(1);
  await expect(page.getByTestId('keys-tab.refresh')).toBeVisible();
  await page.getByTestId('action-search-keys').click();
  await page.keyboard.press('Alt+j');
  await expect(list).toContainText('No shortcut matches.');
  await page.getByTestId('action-clear-keys').click();
  await expect(list.getByTestId(/^keys-/)).toHaveCount(8);
});

test('keys that could not be saved are ours again, and the user is told', async ({ page }) => {
  await page.route('**/api/settings/shortcuts', (route) => route.fulfill({ status: 503, json: { status: 503, code: 'unavailable', message: 'Not now.', detail: '', fields: [] } }));
  await page.getByTestId('keys-list.new').click();
  await page.keyboard.press('Alt+a');
  await expect(page.getByText('Your keys were not saved. Not now.')).toBeVisible();
  await expect(page.getByTestId('keys-list.new')).toHaveText('Alt + N');
});
