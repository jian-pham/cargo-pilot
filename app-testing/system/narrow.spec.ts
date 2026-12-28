import { expect, test } from '@playwright/test';
import { expectNoStrip, expectToFit } from '../narrow';
import { open, openRow } from './session';

const LISTS = ['tenants', 'customers', 'packages', 'programs', 'menu', 'starting-roles', 'administrators', 'log'];

test('every page fits a narrow window', async ({ page }) => {
  test.slow();
  await open(page);
  for (const name of LISTS) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/system/en/${name}`);
    await expect(page.locator('[role=grid]').filter({ visible: true }).first(), name).toBeVisible();
    await expectToFit(page, name);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/system/en/tenants/new');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toBeVisible();
  await expectToFit(page, 'tenants/new');
});

test('a record fits a narrow window and leaves no strip of its list', async ({ page }) => {
  await open(page);
  await openRow(page, 'acme');
  await expectNoStrip(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByTestId('action-edit').click();
  await expectToFit(page, 'the form of a tenant');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByTestId('action-cancel-edit').click();
  await page.getByTestId('view-logic').click();
  await expect(page.getByTestId('logic-bill.vat')).toBeVisible();
  await expectToFit(page, 'the logic of a tenant');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByTestId('action-change-logic').click();
  await expect(page.getByTestId('field-bill_vat')).toBeVisible();
  await expectToFit(page, 'the form of the logic of a tenant');
});
