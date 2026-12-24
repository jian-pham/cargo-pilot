import { expect, test } from '@playwright/test';
import { open } from './session';

test('the rights of a starting role are changed and kept', async ({ page }) => {
  await open(page, '/system/en/starting-roles');
  await expect(page.getByText('Tenants that exist keep theirs.')).toBeVisible();
  await page.getByRole('link', { name: 'OPERATOR' }).click();
  await expect(page).toHaveURL('/system/en/starting-roles/OPERATOR');
  const read = page.getByTestId('right-ADM_ORG_USR:read');
  const write = page.getByTestId('right-ADM_ORG_USR:write');
  await write.click();
  // Changing something includes opening its screen.
  await expect(read).toBeChecked();
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.reload();
  await expect(write).toBeChecked();
  await read.click();
  await expect(write).not.toBeChecked();
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Saved.')).toBeVisible();
});
