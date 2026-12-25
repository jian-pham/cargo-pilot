import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

const moves = (page: Page) => page.getByRole('tabpanel').locator('> div').first().evaluate((screen) => getComputedStyle(screen).animationName);
const saved = (page: Page, status = 204) => page.waitForResponse((answer) => answer.url().endsWith('/api/settings/animations') && answer.status() === status);

/** A user whose animations no other test looks at: the choice stays with the account. */
test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/PROFILE');
  await signIn(page, 'globex', 'acc');
  const animations = page.getByTestId('animations');
  await expect(animations).toBeVisible();
  // An earlier run may have been stopped halfway.
  if (!(await animations.isChecked())) { const kept = saved(page); await animations.click(); await kept; }
});
test.describe.configure({ mode: 'serial' });

test('a user switches animations off, also on another computer, and on again', async ({ page, browser, baseURL }) => {
  expect(await moves(page)).toBe('enter');
  const off = saved(page);
  await page.getByTestId('animations').click();
  await expect.poll(() => moves(page)).toBe('none');
  await off;
  // Popups too, and the menu of the account says the same.
  await page.getByTestId('account-menu').click();
  await expect(page.getByTestId('menu-animations')).not.toBeChecked();
  expect(await page.getByRole('menu').evaluate((menu) => getComputedStyle(menu).animationName)).toBe('none');

  const other = await (await browser.newContext({ baseURL })).newPage();
  await other.goto('/login?redirect=/PROFILE');
  await signIn(other, 'globex', 'acc');
  await expect(other.getByTestId('animations')).not.toBeChecked();
  expect(await moves(other)).toBe('none');
  // The server draws it so already: nothing moves before the scripts run.
  expect(await (await other.request.get('/u/0/en/PROFILE')).text()).toContain('data-animations="off"');
  await other.context().close();

  const on = saved(page);
  await page.getByTestId('menu-animations').click();
  await on;
  await expect.poll(() => moves(page)).toBe('enter');
});

test('a choice that could not be saved is taken back, and the user is told', async ({ page }) => {
  await page.route('**/api/settings/animations', (route) => route.fulfill({ status: 503, json: { status: 503, code: 'unavailable', message: 'Not now.', detail: '', fields: [] } }));
  await page.getByTestId('animations').click();
  await expect(page.getByText('Your choice of animations was not saved. Not now.')).toBeVisible();
  await expect(page.getByTestId('animations')).toBeChecked();
});
