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
  await signIn(page, 'acme', 'admin');
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('Half typed');
  await page.getByTestId('tab-ADM_ORG_ROL').click();
  await page.getByTestId('action-new').click();
  await expect.poll(() => names(page)).toEqual(['HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2']);
});

test('tabs are closed to the left, to the right, and all together', async ({ page }) => {
  await choose(page, 'ADM_ORG_ROL', 'close-left');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2']);
  // One of these holds text that is not saved.
  await choose(page, 'ADM_ORG_ROL', 'close-right');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('tab')).toHaveCount(3);
  await choose(page, 'ADM_ORG_ROL', 'close-right');
  await page.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL']);
  await expect(page).toHaveURL('/u/0/en/ADM_ORG_ROL');
  await choose(page, 'ADM_ORG_ROL', 'close-all');
  await expect.poll(() => names(page)).toEqual(['HOME']);
  await expect(page).toHaveURL('/u/0/en');
});

test('closing the others keeps one tab and shows it', async ({ page }) => {
  await choose(page, 'ADM_ORG_ROL_new', 'close-others');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new']);
  await expect(page).toHaveURL('/u/0/en/ADM_ORG_ROL_new');
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
});

test('a tab is dragged to another place, which a reload keeps', async ({ page }) => {
  await page.getByTestId('tab-ADM_ORG_ROL_new?i=2').dragTo(page.getByTestId('tab-HOME'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new']);
  await page.getByTestId('tab-HOME').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'ADM_ORG_ROL', 'HOME', 'ADM_ORG_ROL_new']);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'ADM_ORG_ROL', 'HOME', 'ADM_ORG_ROL_new']);
});

test('refreshing loads one tab again and leaves the others alone', async ({ page }) => {
  await page.getByTestId('tab-ADM_ORG_ROL').click();
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(new URL(request.url()).pathname); });
  await choose(page, 'ADM_ORG_ROL', 'refresh');
  await expect(page.getByRole('gridcell', { name: 'OPERATOR', exact: true })).toBeVisible();
  expect(calls).toEqual(['/api/roles']);
  await choose(page, 'ADM_ORG_ROL_new', 'refresh');
  await page.getByTestId('action-confirm').click();
  await page.getByTestId('tab-ADM_ORG_ROL_new').click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});
