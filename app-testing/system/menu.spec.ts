import { expect, type Page, test } from '@playwright/test';
import { open, row, uniqueCode } from './session';

// One menu for all of them, so they take turns.
test.describe.configure({ mode: 'default' });
test.beforeEach(({ page }) => open(page, '/system/en/menu'));

async function act(page: Page, code: string, action: string) {
  await page.locator(`[data-row-id$=":${code}"]`).getByTestId('row-actions').click();
  await page.getByTestId(`action-row-${action}`).click();
}
const codes = (page: Page) => page.locator('[data-row-id]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);

test('AC-5 an area and a group are added, moved and deleted', async ({ page }) => {
  const area = uniqueCode('S_').toUpperCase();
  const group = uniqueCode('S_').toUpperCase();
  await page.getByTestId('action-add-area').click();
  await page.getByTestId('field-code').fill('TOOLS');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Contains a character that is not allowed, or starts or ends wrongly.')).toBeVisible();
  await expect(page.getByText('Required')).toHaveCount(2);
  await page.getByTestId('field-code').fill(area);
  await page.getByTestId('field-nameEn').fill('Tools');
  await page.getByTestId('field-nameVi').fill('Công cụ');
  await page.getByTestId('action-submit').click();
  await expect(row(page, `AREA:${area}`)).toContainText('Added here');
  expect((await codes(page)).at(-1)).toBe(`AREA:${area}`);

  await act(page, area, 'up');
  await expect.poll(async () => (await codes(page)).at(-1)).toBe('AREA:ADM');

  await act(page, area, 'add-group');
  await page.getByTestId('field-code').fill(group);
  await page.getByTestId('field-nameEn').fill('Lists');
  await page.getByTestId('field-nameVi').fill('Danh sách');
  await page.getByTestId('action-submit').click();
  // The level that holds it opens by itself.
  await expect(row(page, `GROUP:${group}`)).toContainText('Lists');

  await act(page, area, 'delete');
  await page.getByTestId('action-confirm').click();
  await expect(page.getByText('This still holds something.')).toBeVisible();
  for (const [kind, code] of [['GROUP', group], ['AREA', area]]) {
    await act(page, code, 'delete');
    await page.getByTestId('action-confirm').click();
    await expect(row(page, `${kind}:${code}`)).toHaveCount(0);
  }
  await expect(page.getByText('This still holds something.')).toHaveCount(0);
});

test('an entry of the product is renamed and hidden, and goes back to standard', async ({ page }) => {
  await page.getByTestId('fold-MDM').click();
  const companies = row(page, 'GROUP:MDM_CMP');
  await act(page, 'MDM_CMP', 'edit');
  await page.getByTestId('field-nameEn').fill('Business partners');
  await page.getByTestId('action-submit').click();
  await expect(companies).toContainText('Business partners');
  await expect(companies).toContainText('Changed here');
  await page.getByTestId('shown-MDM_CMP').click();
  await expect(page.getByTestId('shown-MDM_CMP')).not.toBeChecked();
  await page.reload();
  await page.getByTestId('fold-MDM').click();
  await expect(companies).toContainText('Business partners');
  await act(page, 'MDM_CMP', 'standard');
  await expect(companies).toContainText('Companies');
  await expect(companies).not.toContainText('Changed here');
  await expect(page.getByTestId('shown-MDM_CMP')).toBeChecked();
});

test('what administration needs cannot be hidden', async ({ page }) => {
  await expect(page.getByTestId('shown-ADM')).toBeDisabled();
  await expect(page.getByTestId('shown-MDM')).toBeEnabled();
});

test('the search opens the way to a screen, and the menu is shown as a role sees it', async ({ page }) => {
  await page.getByTestId('search').fill('doi tac');
  await page.getByTestId('search').press('Enter');
  await expect.poll(async () => (await codes(page)).slice(0, 3)).toEqual(['AREA:MDM', 'GROUP:MDM_CMP', 'PROGRAM:MDM_CMP_PTN']);
  await page.getByTestId('search').fill('');
  await page.getByTestId('search').press('Enter');
  await expect(row(page, 'AREA:ADM')).toBeVisible();
  await page.getByTestId('viewer').click();
  await page.getByRole('option', { name: 'Read only' }).click();
  await expect(page.getByText('This is what somebody with only this role sees.')).toBeVisible();
  await expect(row(page, 'AREA:MDM')).toBeVisible();
  await expect(row(page, 'AREA:ADM')).toHaveCount(0);
});
