import { expect, test } from '@playwright/test';
import { confirmSave, openRow, panel, signIn } from './session';

// Both ways to open a record (ADR 0026). Only in a build with NEXT_PUBLIC_TRIAL=on; see components.spec.ts.
test.skip(process.env.TRIAL !== 'on', 'the application was built without the trial pages');

test('a record is read beside its list, changed with its button, and opened in a tab of its own', async ({ page }) => {
  await page.goto('/login?redirect=/RECORD_TRIAL');
  await signIn(page, 'acme', 'viewer');
  await openRow(page, 'Delta Freight');
  await expect(panel(page).getByRole('heading', { name: 'SHP-26-0002' })).toBeVisible();
  await panel(page).getByTestId('view-charges').click();
  await expect(panel(page).getByText('Ocean freight')).toBeVisible();
  // Viewing the next record starts with its details.
  await openRow(page, 'Nordic Timber');
  await expect(panel(page).getByRole('heading', { name: 'SHP-26-0003' })).toBeVisible();
  await expect(panel(page).getByText('Ocean freight')).toHaveCount(0);

  await panel(page).getByTestId('action-edit').click();
  await panel(page).getByLabel('Vessel').fill('Changed 001');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page)).toContainText('Changed 001');
  await panel(page).getByTestId('action-open-tab').click();
  await expect(page).toHaveURL('/u/0/en/RECORD_TRIAL_3');
  await expect(page.getByTestId('tab-RECORD_TRIAL_3')).toHaveText(/SHP-26-0003/);
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByText('CPLU 204815 3').first()).toBeVisible();
});
