import { expect, type Page, test } from '@playwright/test';
import { confirmSave, expectOverTheList, openMenu, openRow, openScreen, panel, rowEntry, rowOf, search, signIn } from './session';

const entries = (page: Page) => page.getByRole('menuitem');
/** An address is pushed a moment after the click, so what must not come is waited for. */
async function expectNothingOpened(page: Page, address: string) {
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(address);
  await expect(panel(page)).toHaveCount(0);
}

test('a click chooses a row, a double click does no more, and a right click opens it and offers what can be done', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'ops');
  await page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true }).click();
  await page.getByRole('gridcell', { name: /^Blue Ocean Garments/ }).click();
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true }).dblclick();
  await expectNothingOpened(page, '/u/0/en/MDM_CMP_PTN');
  // Nothing of ours stands in the row.
  await expect(rowOf(page, 'BLUEOCEAN').getByRole('button')).toHaveCount(0);

  await openMenu(page, rowOf(page, 'BLUEOCEAN'));
  await expect(entries(page)).toHaveText(['View', 'History']);
  await rowEntry(page, 'view').click();
  await expect(panel(page).getByRole('heading', { name: 'BLUEOCEAN' })).toBeVisible();
  // To read first. The form is one step further, in the panel.
  await expect(panel(page).getByLabel('Name')).toHaveCount(0);
  await expect(page.getByRole('row').filter({ has: page.locator('[data-open]') }).first()).toContainText('BLUEOCEAN');
  await panel(page).getByTestId('action-edit').click();
  await expect(panel(page).getByLabel('Name')).toHaveValue(/Blue Ocean/);
  await panel(page).getByTestId('action-cancel-edit').click();

  await openRow(page, 'BLUEOCEAN', 'history');
  await expect(panel(page).getByTestId('view-history')).toHaveAttribute('aria-selected', 'true');
});

test('the keys open the menu of a row, and from there the row', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true }).click();
  await page.keyboard.press('Enter');
  await expectNothingOpened(page, '/u/0/en/MDM_CMP_PTN');
  // Enter went to the cell below, as in a spreadsheet.
  await page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true }).click();
  await page.keyboard.press('Shift+F10');
  await expect(entries(page)).toHaveText(['View', 'History']);
  // The first entry has the keyboard already.
  await page.keyboard.press('Enter');
  await expect(panel(page).getByRole('heading', { name: 'BLUEOCEAN' })).toBeVisible();
});

test('a role opens in its tab from the menu of its row, and is deleted there after a question', async ({ page }) => {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  await page.goto('/login?redirect=/ADM_ORG_ROL_new');
  await signIn(page, 'acme', 'admin');
  await page.getByTestId('field-code').fill(code);
  await page.getByTestId('field-name').fill('To delete');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page).toHaveURL(/ADM_ORG_ROL_\d+$/);
  const address = page.url();
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await search(page, code);
  const cell = page.getByRole('gridcell', { name: code, exact: true });
  const list = page.url();
  await cell.dblclick();
  await expectNothingOpened(page, list);
  await openRow(page, code);
  await expect(page).toHaveURL(address);
  const remove = page.getByTestId('action-delete').filter({ visible: true });
  await remove.click();
  await page.getByTestId('action-cancel').click();
  await remove.click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByRole('tab', { name: code })).toHaveCount(0);
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await search(page, code);
  await expect(page.getByText(`No role matches “${code}”.`)).toBeVisible();
  await expect(cell).toHaveCount(0);
});

test('a double click edits a cell of the menu, a right click in the editor keeps what was typed, and Escape gives it up', async ({ page }) => {
  await page.goto('/login?redirect=/ADM_MNU_MST');
  await signIn(page, 'acme', 'admin');
  const cell = page.locator('[data-row-id="AREA:MDM"] [data-col-id="name"]');
  await cell.dblclick();
  const name = page.locator('.gn-cell-editing').getByLabel('Name', { exact: true });
  await name.fill('Half typed');
  // There the browser has its own menu, to paste.
  await name.click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(name).toHaveValue('Half typed');
  // Save and Delete stand above the table, never in it (ADR 0026).
  await expect(page.getByRole('grid').filter({ visible: true }).getByRole('button', { name: /^(Save|Cancel|Edit|Delete)/ })).toHaveCount(0);
  await name.press('Escape');
  await expect(cell).not.toContainText('Half typed');
  await expect(page.getByTestId('action-table-save')).toBeDisabled();
});

test('a record lies over the list, with its buttons at the bottom right, to read and to change', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/login?redirect=/ADM_ORG_OFC');
  await signIn(page, 'acme', 'admin');
  await expectOverTheList(page, async () => { await openMenu(page, page.locator('[data-row-id]')); await rowEntry(page, 'view').click(); }, 'action-edit');
  await expectOverTheList(page, () => panel(page).getByTestId('action-edit').click(), 'action-submit');
  // Another part has buttons of its own, or none.
  await panel(page).getByTestId('view-history').click();
  await expect(panel(page).getByTestId('action-submit')).toBeHidden();
  await panel(page).getByTestId('view-details').click();
  // The button stands outside the form, and Enter in a field still sends it.
  const name = panel(page).getByLabel('Name');
  await name.fill('');
  await name.press('Enter');
  await expect(panel(page).getByText('Required', { exact: true })).toBeVisible();
  // Nothing but its button closes it.
  await page.mouse.click(600, 850);
  await expect(panel(page)).toBeVisible();
});
