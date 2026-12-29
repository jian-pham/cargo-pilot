import { expect, type Page, test } from '@playwright/test';
import { closePanel, confirmSave, openMenu as openRowMenu, rowEntry, scrollTo, signIn } from './session';

// One menu of one company for all of them, so they take turns.
test.describe.configure({ mode: 'default' });

async function openMenu(page: Page) {
  await page.goto('/login');
  await signIn(page, 'globex', 'admin');
  await expect(page.getByTestId('area-ADM')).toBeVisible();
  await page.goto('/u/0/en/ADM_MNU_MST');
  await expect(row(page, 'AREA:ADM')).toBeVisible();
}
const row = (page: Page, key: string) => page.locator(`[role=tabpanel]:not([hidden]) .gn-pane-center [data-row-id="${key}"]`);
const cell = (page: Page, key: string, column: string) => row(page, key).locator(`[data-col-id="${column}"]`);
/** Replaces what stands in a cell. */
async function typeInto(page: Page, key: string, column: string, text: string) {
  await cell(page, key, column).click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(cell(page, key, column)).toHaveText(text);
}
async function saveTable(page: Page) {
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByTestId('action-table-save')).toHaveText('Save');
  await expect(page.getByTestId('action-table-discard')).toBeDisabled();
}
async function toStandard(page: Page) {
  await closePanel(page);
  await page.getByTestId('action-standard-all').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByTestId('action-standard-all')).toHaveCount(0);
}

test('AC-1, AC-6 a renamed group is seen in this company only, and goes back to standard with the whole menu', async ({ page, browser, baseURL }) => {
  await openMenu(page);
  await page.getByTestId('fold-MDM').click();
  await typeInto(page, 'GROUP:MDM_CMP', 'name', 'Given up');
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();
  await expect(row(page, 'GROUP:MDM_CMP')).toContainText('Companies');
  await typeInto(page, 'GROUP:MDM_CMP', 'name', 'Business partners');
  await saveTable(page);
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

test('AC-30 an icon that is chosen for a group and a screen is in the menu at the side', async ({ page }) => {
  await openMenu(page);
  await page.getByTestId('fold-MDM').click();
  await page.getByTestId('fold-MDM_CMP').click();
  for (const key of ['GROUP:MDM_CMP', 'PROGRAM:MDM_CMP_PTN']) {
    await cell(page, key, 'icon').dblclick();
    await page.getByRole('option', { name: 'Star', exact: true }).click();
    await expect(cell(page, key, 'icon')).toHaveText('Star');
  }
  await saveTable(page);
  await page.getByTestId('area-MDM').click();
  await expect(page.getByRole('heading', { name: 'Companies' }).locator('svg')).toHaveCount(1);
  await expect(page.getByTestId('menu-MDM_CMP_PTN').locator('svg.lucide-star')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Places' }).locator('svg')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await toStandard(page);
});

test('AC-3 a hidden screen leaves the menu, and its address still opens', async ({ page }) => {
  await openMenu(page);
  // A screen that no other spec opens from the menu of this company.
  await page.getByTestId('fold-ADM').click();
  await page.getByTestId('fold-ADM_LOG').click();
  await page.getByTestId('shown-ADM_LOG_ACT').click();
  await expect(page.getByTestId('shown-ADM_LOG_ACT')).not.toBeChecked();
  await saveTable(page);
  await page.getByTestId('action-menu-search').click();
  await page.getByTestId('menu-search').fill('ADM_LOG_ACT');
  await expect(page.getByTestId('menu-ADM_LOG_ACT')).toHaveCount(0);
  await page.goto('/u/0/en/ADM_LOG_ACT');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('grid')).toBeVisible();
  await page.goto('/u/0/en/ADM_MNU_MST');
  await toStandard(page);
});

test('the screens the company bought are read, and the rights of a role lead to the roles', async ({ page }) => {
  await openMenu(page);
  await page.goto('/u/0/en/ADM_MNU_PGM');
  // A tree, closed at first. Its areas and groups are only headings.
  await expect(row(page, 'AREA:MDM').first()).toBeVisible();
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(0);
  await row(page, 'AREA:MDM').getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.locator('[role=tabpanel]:not([hidden])').getByTestId('fold-MDM').click();
  // A double click on a heading does what its arrow does, and on the arrow it is two clicks.
  await row(page, 'GROUP:MDM_CMP').getByRole('gridcell').first().dblclick();
  await expect(row(page, 'MDM_CMP_PTN')).toBeVisible();
  await page.locator('[role=tabpanel]:not([hidden])').getByTestId('fold-MDM_CMP').dblclick();
  await expect(row(page, 'MDM_CMP_PTN')).toBeVisible();
  // AC-12: to its place in the menu, and back.
  await openRowMenu(page, row(page, 'MDM_CMP_PTN'));
  await rowEntry(page, 'menu').click();
  await expect(page).toHaveURL('/u/0/en/menu?open=PROGRAM.MDM_CMP_PTN');
  await expect(row(page, 'PROGRAM:MDM_CMP_PTN').filter({ has: page.locator('[data-open]') })).toHaveCount(1);
  await openRowMenu(page, row(page, 'PROGRAM:MDM_CMP_PTN'));
  await rowEntry(page, 'program').click();
  await expect(page).toHaveURL('/u/0/en/programs?q=MDM_CMP_PTN');
  // The search opens the way to it.
  await expect(row(page, 'MDM_CMP_PTN')).toBeVisible();
  await page.goto('/u/0/en/ADM_MNU_ROL');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('gridcell', { name: 'ADMIN', exact: true })).toBeVisible();
});

test('a short list shows all its rows, also when a long text makes one higher', async ({ page }) => {
  await openMenu(page);
  await page.setViewportSize({ width: 900, height: 760 });
  await page.goto('/u/0/vi/ADM_MNU_PGM?q=ADM_ORG');
  await expect.poll(async () => (await row(page, 'ADM_ORG_USR').first().boundingBox())?.height ?? 0).toBeGreaterThan(40);
  await expect.poll(() => page.locator('.gn-scroller').filter({ has: page.locator('[data-row-id=ADM_ORG_USR]') }).evaluate((part) => part.scrollHeight - part.clientHeight)).toBeLessThanOrEqual(1);
});

test('AC-14 a company types a new group in a row of its own menu, and a refusal keeps the text', async ({ page }) => {
  await openMenu(page);
  await openRowMenu(page, row(page, 'AREA:MDM'));
  await rowEntry(page, 'add-group').click();
  await expect(cell(page, 'GROUP:#1', 'name')).toHaveClass(/gn-cell-focus/);
  await typeInto(page, 'GROUP:#1', 'name', 'Own lists');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByText('Contains a character that is not allowed, or starts or ends wrongly.')).toBeVisible();
  await typeInto(page, 'GROUP:#1', 'code', 'X_LISTS');
  // An area that no other spec opens, because they work in this company at the same time.
  await scrollTo(page, page.getByTestId('shown-OCE'));
  await page.getByTestId('shown-OCE').click();
  const path = '**/api/menu/changes';
  await page.route(path, (route) => route.abort());
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();
  await scrollTo(page, row(page, 'GROUP:#1'));
  await expect(cell(page, 'GROUP:#1', 'name')).toHaveText('Own lists');
  await page.unroute(path);
  await saveTable(page);
  await scrollTo(page, row(page, 'GROUP:X_LISTS'));
  await expect(row(page, 'GROUP:X_LISTS')).toContainText('Own lists');
  await scrollTo(page, page.getByTestId('shown-OCE'));
  await expect(page.getByTestId('shown-OCE')).not.toBeChecked();

  // The backend names the row that somebody else has now, and nothing is saved.
  await scrollTo(page, row(page, 'GROUP:X_LISTS'));
  await cell(page, 'GROUP:X_LISTS', 'code').click();
  await page.getByTestId('action-new').click();
  await typeInto(page, 'GROUP:#2', 'name', 'Twice');
  await typeInto(page, 'GROUP:#2', 'code', 'X_TWICE');
  await page.route(path, (route) => route.continue({ postData: route.request().postData()!.replace('X_TWICE', 'X_LISTS') }));
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByText('Already in use.')).toBeVisible();
  await page.unroute(path);
  await scrollTo(page, row(page, 'GROUP:#2'));
  await cell(page, 'GROUP:#2', 'code').click();
  await page.getByTestId('action-list-delete').click();
  await expect(row(page, 'GROUP:#2')).toHaveCount(0);

  await scrollTo(page, row(page, 'GROUP:X_LISTS'));
  await cell(page, 'GROUP:X_LISTS', 'code').click();
  // From the menu of its row. It waits for Save, together with another change.
  await openRowMenu(page, row(page, 'GROUP:X_LISTS'));
  await rowEntry(page, 'delete').click();
  await scrollTo(page, page.getByTestId('shown-OCE'));
  await page.getByTestId('shown-OCE').click();
  await expect(page.getByTestId('action-table-save')).toHaveText('Save (2)');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByRole('alertdialog')).toContainText('Deleted for good: Own lists.');
  await confirmSave(page);
  await expect(row(page, 'GROUP:X_LISTS')).toHaveCount(0);
  await scrollTo(page, page.getByTestId('shown-OCE'));
  await expect(page.getByTestId('shown-OCE')).toBeChecked();
  // Nothing differs from the standard any more.
  await expect(page.getByTestId('action-standard-all')).toHaveCount(0);
});
