import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

/** AC numbers: app-document/01-business/tenant-options.md. */
const headings = (page: Page) => page.getByRole('columnheader').filter({ hasText: /\S/ });
const saved = (page: Page, method: string) => page.waitForResponse((answer) => answer.url().endsWith('/own-columns') && answer.request().method() === method && answer.ok());

test('ac3 a user arranges the columns of a list, finds them again, and goes back to those of the company', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await page.getByTestId('action-columns').click();
  const company = page.getByRole('menuitem', { name: "Back to the company's columns" });
  // An earlier run may have been stopped halfway.
  if (await company.isEnabled()) { const gone = saved(page, 'DELETE'); await company.click(); await gone; await page.getByTestId('action-columns').click(); }
  await expect(headings(page)).toHaveText(['Code', 'Name', 'Partner group', 'Tax ID', 'Email', 'Status']);

  await expect(page.getByRole('menuitemcheckbox', { name: 'Code' })).toBeDisabled();
  const hidden = saved(page, 'PUT');
  await page.getByRole('menuitemcheckbox', { name: 'Tax ID' }).click();
  await hidden;
  await page.keyboard.press('Escape');
  await expect(headings(page)).toHaveText(['Code', 'Name', 'Partner group', 'Email', 'Status']);

  // Without a row the headings stay, as the user left them.
  await page.getByTestId('search').fill('nothing has this name');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('gridcell')).toHaveCount(0);
  await expect(headings(page)).toHaveText(['Code', 'Name', 'Partner group', 'Email', 'Status']);
  await page.getByTestId('search').fill('');
  await page.keyboard.press('Enter');
  await expect(headings(page)).toHaveText(['Code', 'Name', 'Partner group', 'Email', 'Status']);

  const moved = saved(page, 'PUT');
  await headings(page).nth(4).dragTo(headings(page).nth(0), { targetPosition: { x: 4, y: 10 } });
  await moved;
  await expect(headings(page)).toHaveText(['Status', 'Code', 'Name', 'Partner group', 'Email']);

  const name = headings(page).nth(2);
  const before = (await name.boundingBox())!;
  const sized = saved(page, 'PUT');
  await page.mouse.move(before.x + before.width - 2, before.y + 10);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width + 78, before.y + 10, { steps: 5 });
  await page.mouse.up();
  await sized;
  const wide = (await name.boundingBox())!.width;
  expect(wide).toBeGreaterThan(before.width + 60);

  await page.reload();
  await expect(headings(page)).toHaveText(['Status', 'Code', 'Name', 'Partner group', 'Email']);
  await expect(async () => expect(Math.abs((await headings(page).nth(2).boundingBox())!.width - wide)).toBeLessThan(2)).toPass();

  await page.getByTestId('action-columns').click();
  const gone = saved(page, 'DELETE');
  await company.click();
  await gone;
  await expect(headings(page)).toHaveText(['Code', 'Name', 'Partner group', 'Tax ID', 'Email', 'Status']);
});
