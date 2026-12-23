import { expect, type Page, test } from '@playwright/test';
import { openScreen, signIn } from './session';

const names = (page: Page) => page.getByRole('tab').evaluateAll((tabs) => tabs.map((tab) => (tab as HTMLElement).dataset.testid!.slice('tab-'.length)));
const choose = async (page: Page, tab: string, action: string) => {
  await page.getByTestId(`tab-${tab}`).click({ button: 'right' });
  await page.getByTestId(`action-${action}`).click();
};

/** Home, the list, two new records. The second new record is shown. */
test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
  await openScreen(page, 'PARTNER');
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('Half typed');
  await page.getByTestId('tab-PARTNER').click();
  await page.getByTestId('action-new').click();
  await expect.poll(() => names(page)).toEqual(['HOME', 'PARTNER', 'PARTNER_new', 'PARTNER_new?i=2']);
});

test('tabs are closed to the left, to the right, and all together', async ({ page }) => {
  await choose(page, 'PARTNER', 'close-left');
  await expect.poll(() => names(page)).toEqual(['PARTNER', 'PARTNER_new', 'PARTNER_new?i=2']);
  // One of these holds text that is not saved.
  await choose(page, 'PARTNER', 'close-right');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('tab')).toHaveCount(3);
  await choose(page, 'PARTNER', 'close-right');
  await page.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['PARTNER']);
  await expect(page).toHaveURL('/u/0/en/PARTNER');
  await choose(page, 'PARTNER', 'close-all');
  await expect.poll(() => names(page)).toEqual(['HOME']);
  await expect(page).toHaveURL('/u/0/en');
});

test('closing the others keeps one tab and shows it', async ({ page }) => {
  await choose(page, 'PARTNER_new', 'close-others');
  await expect.poll(() => names(page)).toEqual(['PARTNER_new']);
  await expect(page).toHaveURL('/u/0/en/PARTNER_new');
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
});

test('a tab is dragged to another place, which a reload keeps', async ({ page }) => {
  await page.getByTestId('tab-PARTNER_new?i=2').dragTo(page.getByTestId('tab-HOME'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['PARTNER_new?i=2', 'HOME', 'PARTNER', 'PARTNER_new']);
  await page.getByTestId('tab-HOME').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['PARTNER_new?i=2', 'PARTNER', 'HOME', 'PARTNER_new']);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect.poll(() => names(page)).toEqual(['PARTNER_new?i=2', 'PARTNER', 'HOME', 'PARTNER_new']);
});

test('refreshing loads one tab again and leaves the others alone', async ({ page }) => {
  await page.getByTestId('tab-PARTNER').click();
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(new URL(request.url()).pathname); });
  await choose(page, 'PARTNER', 'refresh');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
  expect(calls).toEqual(['/api/partners']);
  await choose(page, 'PARTNER_new', 'refresh');
  await page.getByTestId('action-confirm').click();
  await page.getByTestId('tab-PARTNER_new').click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});
