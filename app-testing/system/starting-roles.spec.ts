import { expect, test } from '@playwright/test';
import { call, confirmSave, open, openRow } from './session';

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
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(write).toBeChecked();
  await page.getByTestId('action-edit').click();
  await read.click();
  await expect(write).not.toBeChecked();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
});

test('closing a record asks first when its form is not saved', async ({ page }) => {
  await open(page, '/system/en/starting-roles?open=ACCOUNTANT');
  await page.getByTestId('action-edit').click();
  const write = page.getByTestId('right-user:write');
  await write.click();
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(write).toBeChecked();
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL('/system/en/starting-roles');
});

test('an area and a group are ticked at once, and somebody who was faster is not overwritten', async ({ page }) => {
  await open(page, '/system/en/starting-roles?open=ACCOUNTANT');
  const area = page.getByTestId('rights-ADM');
  const group = page.getByTestId('rights-ADM_ORG');
  const write = page.getByTestId('right-user:write');
  const partner = page.getByTestId('right-partner:read');
  // To read, like the boxes of the buttons.
  await expect(area).toBeDisabled();
  await page.getByTestId('action-edit').click();
  await expect(page.getByRole('checkbox', { name: 'All rights in Administration' })).toBeEnabled();
  // Partly ticked becomes ticked, also by keyboard.
  await write.click();
  if (await area.getAttribute('aria-checked') !== 'true') {
    await area.focus();
    await page.keyboard.press('Space');
  }
  await expect(area).toBeChecked();
  await expect(group).toBeChecked();
  await expect(write).toBeChecked();
  await expect(page.getByTestId('right-role:write')).toBeChecked();
  await write.click();
  await expect(group).toHaveAttribute('aria-checked', 'mixed');
  await expect(area).toHaveAttribute('aria-checked', 'mixed');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await page.reload();
  await expect(area).toHaveAttribute('aria-checked', 'mixed');
  await expect(page.getByTestId('right-role:write')).toBeChecked();
  await expect(write).not.toBeChecked();

  await page.getByTestId('action-edit').click();
  await group.click();
  await expect(write).toBeChecked();
  const { version, controls } = await call(page, 'get', '/starting-roles/ACCOUNTANT/controls');
  const ofScreens = controls.filter((one: { code: string; given: boolean }) => one.given && !/^(user|role):/.test(one.code)).map((one: { code: string }) => one.code);
  await call(page, 'put', '/starting-roles/ACCOUNTANT/controls', { controls: ofScreens, version });
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByTestId('action-reload')).toHaveCount(0);
  await expect(page.getByTestId('right-role:write')).not.toBeChecked();
  await expect(page.getByTestId('right-office:write')).toBeChecked();
  const before = await partner.getAttribute('aria-checked');
  await area.click();
  await area.click();
  await expect(area).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('right-office:read')).not.toBeChecked();
  await expect(partner).toHaveAttribute('aria-checked', before!);
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
});
