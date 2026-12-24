import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

const names = (page: Page) => page.locator('[role=row] .gn-cell:nth-child(2)');

async function point(page: Page, row: number) {
  const box = (await names(page).nth(row).boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10, { steps: 6 });
}

/** The rows that have the colour of the open one, by their place in the list. */
const coloured = (page: Page) => names(page).evaluateAll((cells) =>
  cells.flatMap((cell, row) => (getComputedStyle(cell).backgroundColor === 'rgba(0, 0, 0, 0)' ? [] : [row])));

test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await names(page).nth(2).click();
  await expect(page.getByTestId('record-panel')).toBeVisible();
  await expect.poll(() => coloured(page)).toEqual([2]);
});

test('a pressed row has the colour at once, and the row that was open never shows again', async ({ page }) => {
  // A range of cells first: it hides the colour of the open row, which came back at the next press.
  await point(page, 4);
  await page.mouse.down();
  await point(page, 6);
  await page.mouse.up();
  await expect(page.locator('.gn-cell-range').first()).toBeVisible();

  await point(page, 8);
  // What every frame shows, from the press until the other record is open.
  await page.evaluate(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    document.addEventListener('mousedown', () => {
      const look = () => {
        document.querySelectorAll('[role=row] .gn-cell:nth-child(2)').forEach((cell, row) => {
          if (getComputedStyle(cell).backgroundColor !== 'rgba(0, 0, 0, 0)') seen.add(String(row));
        });
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }, { once: true });
  });
  await page.mouse.down();
  await expect.poll(() => coloured(page)).toEqual([8]);
  await page.mouse.up();
  await expect(page.locator('[role=row]:has(a[aria-current]) .gn-cell:nth-child(2)')).toHaveText(await names(page).nth(8).innerText());
  expect(await coloured(page)).toEqual([8]);
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(['8']);
});

test('a press that is dragged into a range leaves no mark behind', async ({ page }) => {
  await point(page, 4);
  await page.mouse.down();
  await expect.poll(() => coloured(page)).toEqual([4]);
  await point(page, 6);
  await page.mouse.up();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.gn-cell-range')).toHaveCount(0);
  await expect.poll(() => coloured(page)).toEqual([2]);
});

test('closing the panel after a press leaves no row coloured', async ({ page }) => {
  await names(page).nth(5).click();
  await expect.poll(() => coloured(page)).toEqual([5]);
  await names(page).nth(5).click();
  await page.getByTestId('action-close-panel').click();
  await expect.poll(() => coloured(page)).toEqual([]);
});
