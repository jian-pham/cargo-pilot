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
  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('Half typed');
  await page.getByTestId('tab-MDM_CMP_PTN').click();
  await page.getByTestId('action-new').click();
  await expect.poll(() => names(page)).toEqual(['HOME', 'MDM_CMP_PTN', 'MDM_CMP_PTN_new', 'MDM_CMP_PTN_new?i=2']);
});

test('tabs are closed to the left, to the right, and all together', async ({ page }) => {
  await choose(page, 'MDM_CMP_PTN', 'close-left');
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN', 'MDM_CMP_PTN_new', 'MDM_CMP_PTN_new?i=2']);
  // One of these holds text that is not saved.
  await choose(page, 'MDM_CMP_PTN', 'close-right');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('tab')).toHaveCount(3);
  await choose(page, 'MDM_CMP_PTN', 'close-right');
  await page.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN']);
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await choose(page, 'MDM_CMP_PTN', 'close-all');
  await expect.poll(() => names(page)).toEqual(['HOME']);
  await expect(page).toHaveURL('/u/0/en');
});

test('closing the others keeps one tab and shows it', async ({ page }) => {
  await choose(page, 'MDM_CMP_PTN_new', 'close-others');
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN_new']);
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN_new');
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
});

test('a tab is dragged to another place, which a reload keeps', async ({ page }) => {
  await page.getByTestId('tab-MDM_CMP_PTN_new?i=2').dragTo(page.getByTestId('tab-HOME'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN_new?i=2', 'HOME', 'MDM_CMP_PTN', 'MDM_CMP_PTN_new']);
  await page.getByTestId('tab-HOME').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN_new?i=2', 'MDM_CMP_PTN', 'HOME', 'MDM_CMP_PTN_new']);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect.poll(() => names(page)).toEqual(['MDM_CMP_PTN_new?i=2', 'MDM_CMP_PTN', 'HOME', 'MDM_CMP_PTN_new']);
});

test('refreshing loads one tab again and leaves the others alone', async ({ page }) => {
  await page.getByTestId('tab-MDM_CMP_PTN').click();
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(new URL(request.url()).pathname); });
  await choose(page, 'MDM_CMP_PTN', 'refresh');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
  expect(calls).toEqual(['/api/partners']);
  await choose(page, 'MDM_CMP_PTN_new', 'refresh');
  await page.getByTestId('action-confirm').click();
  await page.getByTestId('tab-MDM_CMP_PTN_new').click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});
