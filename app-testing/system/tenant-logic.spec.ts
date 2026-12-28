import { expect, test } from '@playwright/test';
import { choose, confirmSave, open, panel, uniqueCode, call, DB_HOST, DB_PASSWORD } from './session';

// logic-options.md
test('options AC-3, AC-4 the logic of a tenant is chosen, refused at its field, logged, and goes back to the default', async ({ page }) => {
  const code = uniqueCode('l');
  await call(page, 'post', '/tenants', {
    code, name: 'Logic of E2E', customerCode: 'DEMO', country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en', packageCode: 'BASIC', startsOn: '2026-01-01', endsOn: null,
    connection: { host: DB_HOST, port: 5432, databaseName: `cargopilot_${code}`, username: `cargopilot_${code}`, password: DB_PASSWORD, poolSize: 5 },
  });
  await open(page, `/system/en/tenants?open=${code}`);
  await page.getByTestId('view-logic').click();
  const vat = panel(page).getByTestId('logic-bill.vat');
  await expect(vat).toContainText('Default: Typed by hand');

  await page.getByTestId('action-change-logic').click();
  await choose(page, page.getByTestId('field-bill_vat'), 'Worked out, as one VAT line');
  await page.getByTestId('field-bill_credit-limit').fill('a lot');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByTestId('field-bill_credit-limit')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('field-bill_vat')).toContainText('Worked out, as one VAT line');
  // Only one form is open at a time, and this one stays while another part is looked at.
  await page.getByTestId('view-details').click();
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await page.getByTestId('view-logic').click();
  await page.getByTestId('field-bill_credit-limit').fill('50000');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(vat).toContainText('Worked out, as one VAT line');
  await expect(vat).not.toContainText('Default');
  await expect(panel(page).getByTestId('logic-bill.credit-limit')).toContainText('50000');

  // The tenant has another version now, and its other forms know it.
  await page.getByTestId('view-details').click();
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Logic of E2E, renamed');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page)).toContainText('Logic of E2E, renamed');

  await page.getByTestId('view-logic').click();
  await page.getByTestId('action-change-logic').click();
  await choose(page, page.getByTestId('field-bill_vat'), 'Default: Typed by hand');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(vat).toContainText('Default: Typed by hand');

  await page.goto(`/system/en/log?tenant=${code}`);
  await expect(page.getByRole('row').filter({ hasText: 'bill.credit-limit=50000, bill.vat=ONE_LINE → bill.credit-limit=50000' })).toContainText('Logic of a tenant changed');
});
