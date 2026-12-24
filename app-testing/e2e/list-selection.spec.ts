import { expect, test } from '@playwright/test';
import { signIn } from './session';

test('the row of the open record is not coloured while several cells are selected', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  // The panel covers the right side of the list, so the columns on the left are used.
  await page.getByRole('link', { name: 'BLUEOCEAN', exact: true }).click();
  await expect(page.getByTestId('record-panel')).toBeVisible();
  const cell = page.locator('[role=row]:has(a[aria-current]) .gn-cell').nth(1);
  const colour = () => cell.evaluate((element) => getComputedStyle(element).backgroundColor);
  const none = 'rgba(0, 0, 0, 0)';
  await expect.poll(colour).not.toBe(none);

  const names = page.locator('[role=row] .gn-cell:nth-child(2)');
  const from = (await names.nth(4).boundingBox())!;
  const to = (await names.nth(7).boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + 20, to.y + 10, { steps: 6 });
  await expect(page.locator('.gn-cell-range').first()).toBeVisible();
  await page.mouse.up();
  await expect.poll(colour).toBe(none);
});
