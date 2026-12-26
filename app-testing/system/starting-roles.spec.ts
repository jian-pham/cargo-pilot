import { expect, test } from '@playwright/test';
import { confirmSave, open, openRow } from './session';

test('the rights of a starting role are changed and kept', async ({ page }) => {
  await open(page, '/system/en/starting-roles');
  await expect(page.getByText('Tenants that exist keep theirs.')).toBeVisible();
  await openRow(page, 'OPERATOR');
  await expect(page).toHaveURL('/system/en/starting-roles?open=OPERATOR');
  // First to read.
  await expect(page.getByTestId('right-user:write')).toBeDisabled();
  await page.getByTestId('action-edit').click();
  const read = page.getByTestId('right-user:read');
  const write = page.getByTestId('right-user:write');
  await write.click();
  // Changing something includes opening its screen.
  await expect(read).toBeChecked();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.reload();
  await expect(write).toBeChecked();
  await page.getByTestId('action-edit').click();
  await read.click();
  await expect(write).not.toBeChecked();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.')).toBeVisible();
});
