import { expect, type Page, test } from '@playwright/test';
import { openRow, signIn } from './session';

test('the row of the open record is not coloured while several cells are selected', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  // The panel covers the right side of the list, so the columns on the left are used.
  await openRow(page, 'BLUEOCEAN');
  await expect(page.getByTestId('record-panel')).toBeVisible();
  const row = page.locator('[role=row]:has([data-open])').first();
  const colour = () => row.evaluate((element) => getComputedStyle(element).backgroundColor);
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

/** The codes of the rows that are marked. */
const marked = (page: Page) => page.locator('.gn-pane-center .gn-row').evaluateAll((rows) =>
  rows.filter((row) => getComputedStyle(row).backgroundColor !== 'rgba(0, 0, 0, 0)').map((row) => row.querySelector('.gn-cell')?.textContent));

test('the pressed row is marked, and the mark goes with the arrow keys', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  const codes = page.locator('.gn-pane-center .gn-row .gn-cell:nth-child(1)');
  await expect(codes.nth(5)).toBeVisible();
  const [third, fourth, sixth] = await Promise.all([2, 3, 5].map((row) => codes.nth(row).innerText()));
  expect(await marked(page)).toEqual([]);

  await codes.nth(2).click();
  await expect.poll(() => marked(page)).toEqual([third]);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => marked(page)).toEqual([fourth]);

  // The button of another row takes the mark along, and there is never a second one.
  await openRow(page, sixth!);
  await expect(page.getByTestId('record-panel')).toBeVisible();
  await expect.poll(() => marked(page)).toEqual([sixth]);
  await codes.nth(2).click();
  await expect.poll(() => marked(page)).toEqual([third]);
});
