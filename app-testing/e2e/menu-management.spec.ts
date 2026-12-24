import { expect, type Page, test } from '@playwright/test';
import { closePanel, openMenu as openRowMenu, signIn } from './session';

// One menu of one company for all of them, so they take turns.
test.describe.configure({ mode: 'default' });

async function openMenu(page: Page) {
  await page.goto('/login');
  await signIn(page, 'globex', 'admin');
  await expect(page.getByTestId('area-ADM')).toBeVisible();
  await page.goto('/u/0/en/ADM_MNU_MST');
  await expect(row(page, 'AREA:ADM')).toBeVisible();
}
const row = (page: Page, key: string) => page.locator(`[data-row-id="${key}"]:not(:has([data-testid=row-actions]))`);
async function toStandard(page: Page) {
  await closePanel(page);
  await page.getByTestId('action-standard-all').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByTestId('action-standard-all')).toHaveCount(0);
}

test('AC-1, AC-6 a renamed group is seen in this company only, and goes back to standard with the whole menu', async ({ page, browser, baseURL }) => {
  await openMenu(page);
  await page.getByTestId('fold-MDM').click();
  await openRowMenu(page, row(page, 'GROUP:MDM_CMP'));
  await page.getByTestId('action-row-edit').click();
  await page.getByTestId('field-name').fill('Business partners');
  await page.getByTestId('action-submit').click();
  await expect(row(page, 'GROUP:MDM_CMP')).toContainText('Business partners');
  await page.getByTestId('area-MDM').click();
  await expect(page.getByRole('heading', { name: 'Business partners' })).toBeVisible();
  await page.keyboard.press('Escape');

  const other = await (await browser.newContext({ baseURL })).newPage();
  await other.goto('/login');
  await signIn(other, 'acme', 'viewer');
  await other.getByTestId('area-MDM').click();
  await expect(other.getByRole('heading', { name: 'Companies' })).toBeVisible();
  await other.context().close();

  await toStandard(page);
  await expect(row(page, 'GROUP:MDM_CMP')).toContainText('Companies');
});

test('AC-3 a hidden screen leaves the menu, and its address still opens', async ({ page }) => {
  await openMenu(page);
  await page.getByTestId('fold-MDM').click();
  await page.getByTestId('fold-MDM_CMP').click();
  await page.getByTestId('shown-MDM_CMP_PTN').click();
  await expect(page.getByTestId('shown-MDM_CMP_PTN')).not.toBeChecked();
  await page.getByTestId('action-menu-search').click();
  await page.getByTestId('menu-search').fill('MDM_CMP_PTN');
  await expect(page.getByTestId('menu-MDM_CMP_PTN')).toHaveCount(0);
  await page.goto('/u/0/en/MDM_CMP_PTN');
  await expect(page.getByRole('searchbox')).toBeVisible();
  await page.goto('/u/0/en/ADM_MNU_MST');
  await toStandard(page);
});

test('the screens the company bought are read, and the rights of a role lead to the roles', async ({ page }) => {
  await openMenu(page);
  await page.goto('/u/0/en/ADM_MNU_PGM');
  await expect(row(page, 'MDM_CMP_PTN')).toContainText('Master data › Companies');
  // AC-12: to its place in the menu, and back.
  await openRowMenu(page, row(page, 'MDM_CMP_PTN'));
  await page.getByTestId('action-row-menu').click();
  await expect(page).toHaveURL('/u/0/en/ADM_MNU_MST?open=PROGRAM.MDM_CMP_PTN');
  await expect(row(page, 'PROGRAM:MDM_CMP_PTN').filter({ has: page.locator('[data-open]') })).toHaveCount(1);
  await openRowMenu(page, row(page, 'PROGRAM:MDM_CMP_PTN'));
  await page.getByTestId('action-row-program').click();
  await expect(page).toHaveURL('/u/0/en/ADM_MNU_PGM?q=MDM_CMP_PTN');
  await page.goto('/u/0/en/ADM_MNU_ROL');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('gridcell', { name: 'ADMIN', exact: true })).toBeVisible();
});

test('a short list shows all its rows, also when a long text makes one higher', async ({ page }) => {
  await openMenu(page);
  await page.setViewportSize({ width: 1280, height: 760 });
  await page.goto('/u/0/vi/ADM_MNU_PGM');
  await expect.poll(async () => (await row(page, 'ADM_ORG_USR').first().boundingBox())?.height ?? 0).toBeGreaterThan(40);
  await expect.poll(() => page.locator('.gn-scroller').filter({ has: row(page, 'ADM_ORG_USR') }).evaluate((part) => part.scrollHeight - part.clientHeight)).toBeLessThanOrEqual(1);
});
