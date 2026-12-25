import { expect, type Page, test } from '@playwright/test';
import { signIn } from './session';

/** A thousand locations, without making them. What the server loads for the first page does not come this way. */
async function manyLocations(page: Page) {
  await page.route(/\/api\/locations\?/, async (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const [at, size] = [Number(asked.get('page') ?? 0), Number(asked.get('size') ?? 50)];
    const data = Array.from({ length: size }, (_, i) => at * size + i + 1).map((n) =>
      ({ id: n, code: `L${n}`, name: `Location ${n}`, country: 'VN', kinds: ['SEAPORT'], timeZone: 'Asia/Ho_Chi_Minh', active: true, version: 0 }));
    await route.fulfill({ json: { data, meta: { page: at, size, total: 1000 } } });
  });
}
const places = (page: Page) => page.getByRole('navigation', { name: 'Pages' }).locator('[data-testid^=page-], span').allTextContents();

test('the numbers of the pages stay in seven places, and the rows of a page can be chosen', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/u/0/en/MDM_LOC_LCN')}`);
  await signIn(page, 'acme', 'ops');
  await manyLocations(page);
  await page.getByTestId('search').fill('L');
  await page.getByTestId('search').press('Enter');
  await expect.poll(() => places(page)).toEqual(['1', '2', '3', '4', '5', '…', '20']);
  await page.getByTestId('page-5').click();
  await expect.poll(() => places(page)).toEqual(['1', '…', '4', '5', '6', '…', '20']);
  await expect(page.getByRole('gridcell', { name: 'L201', exact: true })).toBeVisible();

  // Counted over the whole list, and gone with the row.
  const position = page.getByTestId('row-position');
  await expect(position).toHaveCount(0);
  await page.getByRole('gridcell', { name: 'L201', exact: true }).click();
  await expect(position).toHaveText('Row 201 / 1000');
  await page.keyboard.press('ArrowDown');
  await expect(position).toHaveText('Row 202 / 1000');
  await page.getByTestId('page-6').click();
  await expect(page.getByRole('gridcell', { name: 'L251', exact: true })).toBeVisible();
  await expect(position).toHaveCount(0);
  await page.getByTestId('page-5').click();

  await page.getByTestId('page-size').click();
  await page.getByRole('option', { name: '100 / page', exact: true }).click();
  await expect(page).toHaveURL(/size=100&page=3/);
  await expect(page.getByRole('gridcell', { name: 'L201', exact: true })).toBeVisible();
  await page.getByTestId('page-10').click();
  await expect.poll(() => places(page)).toEqual(['1', '…', '6', '7', '8', '9', '10']);
  await expect(page.getByTestId('action-next')).toBeDisabled();
});
