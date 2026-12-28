import { expect, type Page, test } from '@playwright/test';
import { choose, closePanel, confirmSave, openMenu, openScreen, panel, rowEntry, rowOf, signIn } from './session';

/** AC numbers: app-document/01-business/code-lists.md. In globex, because a company's choices are in the forms of every test in it. */
const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');
const cell = (page: Page, key: string, column: string) => page.locator(`.gn-pane-center [data-row-id="${key}"] [data-col-id="${column}"]`);

async function typeInto(page: Page, key: string, column: string, text: string) {
  await cell(page, key, column).click();
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(cell(page, key, column)).toHaveText(text);
}
/** Sends what waits, and answers the status. */
async function saveTable(page: Page) {
  const answer = page.waitForResponse((r) => r.url().includes('/api/choice-lists/partner-group/changes'));
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  return (await answer).status();
}
async function mark(page: Page, code: string) {
  await rowOf(page, code).getByRole('gridcell').first().click();
  await page.getByTestId('action-list-delete').click();
}
async function savePartner(page: Page) {
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
}

test('AC-2, AC-4 and AC-5: a choice is added and used, cannot be deleted then, and is no longer offered once it is inactive', async ({ page }) => {
  const stamp = Date.now().toString(36).toUpperCase();
  const [used, unused] = [`E2E-${stamp}`, `E2E-${stamp}-B`];
  const [usedName, unusedName] = [`Used ${stamp}`, `Unused ${stamp}`];
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_MCD');
  await signIn(page, 'globex', 'admin');
  await page.getByTestId('list-partner-group').click();

  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'code', used);
  await typeInto(page, 'new-1', 'name', usedName);
  // Both stand first: the table draws only the rows in sight, and every run leaves one that is used.
  await typeInto(page, 'new-1', 'sortOrder', '1');
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-2', 'code', unused);
  await typeInto(page, 'new-2', 'name', unusedName);
  // Added later, and offered first.
  await typeInto(page, 'new-2', 'sortOrder', '0');
  expect(await saveTable(page)).toBe(200);
  await expect(page.getByTestId(`active-${used}`)).toBeChecked();

  // AC-2
  await openScreen(page, 'MDM_CMP_PTN');
  await shown(page).getByRole('button', { name: 'New', exact: true }).click();
  await panel(page).getByTestId('field-code').fill(used);
  await panel(page).getByTestId('field-name').fill('Partner of the choices test');
  // Other specs make globex ask for these for a while, or hide the email.
  await panel(page).getByTestId('field-taxId').fill('T1');
  const email = panel(page).getByTestId('field-email');
  if (await email.count()) await email.fill('choices@example.com');
  await panel(page).getByTestId('field-partnerGroup').click();
  await expect(page.getByRole('option', { name: usedName, exact: true })).toBeVisible();
  const offered = await page.getByRole('option').allInnerTexts();
  expect(offered.indexOf(unusedName)).toBeGreaterThanOrEqual(0);
  expect(offered.indexOf(unusedName)).toBeLessThan(offered.indexOf(usedName));
  await page.getByRole('option', { name: usedName, exact: true }).click();
  await savePartner(page);
  await expect(panel(page)).toContainText(usedName);

  // AC-4: refused in its cell. Then it is made inactive instead.
  await page.getByTestId('tab-ADM_SYS_MCD').click();
  await mark(page, used);
  expect(await saveTable(page)).toBe(400);
  await expect(rowOf(page, used).locator('[data-refused]')).toHaveAttribute('title', /Make it inactive instead/);
  await openMenu(page, rowOf(page, used));
  await rowEntry(page, 'undo').click();
  await page.getByTestId(`active-${used}`).click();
  await expect(page.getByTestId(`active-${used}`)).not.toBeChecked();
  await rowOf(page, used).locator('[data-col-id="sortOrder"]').click();
  await page.keyboard.type('9999');
  await page.keyboard.press('Enter');
  expect(await saveTable(page)).toBe(200);

  // AC-5
  await page.getByTestId('tab-MDM_CMP_PTN').click();
  await expect(panel(page)).toContainText(usedName);
  await panel(page).getByTestId('action-edit').click();
  await expect(panel(page).getByTestId('field-partnerGroup')).toHaveValue(usedName);
  await panel(page).getByTestId('field-taxId').fill(`T-${stamp}`);
  await savePartner(page);
  await expect(panel(page)).toContainText(`T-${stamp}`);
  await expect(panel(page)).toContainText(usedName);

  // The list can still be filtered by it, but a new partner cannot get it.
  await closePanel(page);
  await choose(page, shown(page).getByTestId('filter-partnerGroup'), usedName);
  await expect(page).toHaveURL(new RegExp(`partnerGroup=${used}`));
  await expect(rowOf(page, used)).toContainText(usedName);
  await shown(page).getByRole('button', { name: 'New', exact: true }).click();
  await panel(page).getByTestId('field-partnerGroup').click();
  await expect(page.getByRole('option', { name: unusedName })).toBeVisible();
  await expect(page.getByRole('option', { name: usedName, exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // What no record has can be deleted.
  await page.getByTestId('tab-ADM_SYS_MCD').click();
  await mark(page, unused);
  expect(await saveTable(page)).toBe(200);
  await expect(page.getByTestId(`active-${unused}`)).toHaveCount(0);
});
