import { expect, test } from '@playwright/test';
import { expectOverTheList, openMenu, openRow, openScreen, panel, signIn } from './session';

test('a click on a row opens nothing, and its button views, edits and shows the history', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'ops');
  await page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true }).click();
  await page.getByRole('gridcell', { name: /^Blue Ocean Garments/ }).click();
  await expect(page).toHaveURL('/u/0/en/MDM_CMP_PTN');
  await expect(panel(page)).toHaveCount(0);

  // Anywhere in the cell, not only on the three dots.
  const key = await page.getByRole('row').filter({ hasText: 'BLUEOCEAN' }).getAttribute('data-row-id');
  await page.locator(`[data-row-id="${key}"]`).getByRole('gridcell').last().click({ position: { x: 3, y: 3 } });
  await expect(page.getByRole('menuitem')).toHaveText(['View', 'Edit', 'History']);
  await page.keyboard.press('Escape');

  await openRow(page, 'BLUEOCEAN');
  await expect(panel(page).getByRole('heading', { name: 'BLUEOCEAN' })).toBeVisible();
  await expect(panel(page).getByLabel('Name')).toHaveCount(0);
  await expect(page.getByRole('row').filter({ has: page.locator('[data-open]') }).first()).toContainText('BLUEOCEAN');

  // The form of the record that is open already, and once more after it was closed.
  await openRow(page, 'BLUEOCEAN', 'edit');
  await expect(panel(page).getByLabel('Name')).toHaveValue(/Blue Ocean/);
  await openRow(page, 'BLUEOCEAN', 'edit');
  await panel(page).getByTestId('action-cancel-edit').click();
  await expect(panel(page).getByTestId('action-edit')).toBeVisible();
  await expect(panel(page).getByLabel('Name')).toHaveCount(0);

  await openRow(page, 'BLUEOCEAN', 'history');
  await expect(panel(page).getByTestId('view-history')).toHaveAttribute('aria-selected', 'true');
  // Of a record that is not open yet.
  await panel(page).getByTestId('action-close-panel').click();
  await openRow(page, 'BLUEOCEAN', 'edit');
  await expect(panel(page).getByLabel('Name')).toHaveValue(/Blue Ocean/);
});

test('who may only read is not offered to edit', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await openMenu(page, page.getByRole('row').filter({ hasText: 'BLUEOCEAN' }));
  await expect(page.getByRole('menuitem')).toHaveText(['View', 'History']);
});

test('a role is deleted from its row, after a question', async ({ page }) => {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  await page.goto('/login?redirect=/ADM_ORG_ROL_new');
  await signIn(page, 'acme', 'admin');
  await page.getByTestId('field-code').fill(code);
  await page.getByTestId('field-name').fill('To delete');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(/ADM_ORG_ROL_\d+$/);
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await openRow(page, code, 'delete');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('gridcell', { name: code, exact: true })).toBeVisible();
  await openRow(page, code, 'delete');
  await page.getByTestId('action-confirm').click();
  await expect(page.getByRole('gridcell', { name: code, exact: true })).toHaveCount(0);
  // Its tab is closed with it.
  await expect(page.getByRole('tab', { name: code })).toHaveCount(0);
});

test('a record lies over the list, with its buttons at the bottom right, to read and to change', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/login?redirect=/ADM_ORG_OFC');
  await signIn(page, 'acme', 'admin');
  await expect(page.getByTestId('row-actions').first()).toBeVisible();
  await expectOverTheList(page, async () => {
    await page.getByTestId('row-actions').first().click();
    await page.getByTestId('action-row-view').click();
  }, 'action-edit');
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
