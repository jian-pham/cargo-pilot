import { expect, test } from '@playwright/test';
import { call, CODE_IN_USE, editor, editRow, expectButtonsOutside, expectOverTheList, open, openRow, panel, row, rowClosed, saveRow, uniqueCode } from './session';

test('a customer is added and changed in its row, suspended and activated', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('action-new').click();
  await expect(editor(page, 'Code')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Code is required')).toBeVisible();
  const code = uniqueCode('C').toUpperCase();
  await editor(page, 'Code').fill('demo');
  await page.keyboard.press('Tab');
  await editor(page, 'Name').fill('Northwind');
  await page.keyboard.press('Enter');
  // Refused: what was typed is still there, and is sent again with another code.
  await expect(page.getByText(CODE_IN_USE)).toBeVisible();
  await expect(editor(page, 'Name')).toHaveValue('Northwind');
  await editor(page, 'Code').fill(code);
  await saveRow(page);
  await rowClosed(page);
  await expect(page.getByText(CODE_IN_USE)).toHaveCount(0);
  await expect(row(page, code).or(page.getByText(`“${code}” was added.`)).first()).toBeVisible();

  await page.getByTestId('search').fill(code);
  await page.getByTestId('search').press('Enter');
  await expect(page).toHaveURL(`/system/en/customers?q=${code}`);
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(1);
  await editRow(page, code);
  await expect(editor(page, 'Name')).toBeFocused();
  await expect(editor(page, 'Code')).toHaveCount(0);
  await editor(page, 'Name').fill('Given up');
  await page.keyboard.press('Escape');
  await expect(row(page, code)).toContainText('Northwind');
  await editRow(page, code);
  await expect(editor(page, 'Name')).toHaveValue('Northwind');
  await editor(page, 'Name').fill('Northwind Logistics');
  await editor(page, 'Contact').fill('owner@northwind.example');
  await page.keyboard.press('Control+s');
  await rowClosed(page);
  await expect(row(page, code)).toContainText('Northwind Logisticsowner@northwind.example');

  // The buttons above the list act on the row that the user is on, and the keys of the grid do the same.
  await page.getByTestId('action-list-edit').click();
  await expect(editor(page, 'Name')).toBeFocused();
  await expectButtonsOutside(page);
  await editor(page, 'Name').fill('Given up');
  await page.getByTestId('action-list-cancel').click();
  await rowClosed(page);
  await expect(row(page, code)).toContainText('Northwind Logistics');
  for (const start of [() => row(page, code).getByRole('gridcell', { name: 'owner@' }).dblclick(), () => page.keyboard.press('F2')]) {
    await start();
    await expect(editor(page, 'Contact')).toBeFocused();
    await page.keyboard.press('Escape');
    await rowClosed(page);
  }

  await openRow(page, code);
  await page.getByTestId('action-suspend').click();
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Suspended')).toBeVisible();
  await page.getByTestId('action-activate').click();
  await expect(page.getByTestId('action-suspend')).toBeVisible();

});

test('a row with something typed is left only after a question, and pressing another row saves it', async ({ page }) => {
  const prefix = uniqueCode('L').toUpperCase();
  for (const n of [1, 2]) await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  const search = async (text: string) => { await page.getByTestId('search').fill(text); await page.getByTestId('search').press('Enter'); };
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('Half typed');
  await search(`${prefix}2`);
  await page.getByTestId('action-cancel').click();
  await expect(editor(page, 'Name')).toHaveValue('Half typed');
  await page.getByRole('button', { name: 'Close Customers' }).click();
  await page.getByTestId('action-cancel').click();
  await expect(editor(page, 'Name')).toHaveValue('Half typed');
  await editor(page, 'Name').press('Escape');
  await expect(row(page, `${prefix}1`)).toHaveCount(0);

  await search(prefix);
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('Half typed');
  await search(`${prefix}2`);
  await page.getByTestId('action-confirm').click();
  await expect(row(page, `${prefix}1`)).toHaveCount(0);
  await search(prefix);
  await expect(row(page, `${prefix}1`)).toContainText('Customer 1');

  // A right click elsewhere neither saves nor gives up what was typed. In an editor the browser has its own menu.
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('Saved by a press');
  await row(page, `${prefix}2`).getByRole('gridcell').first().click({ button: 'right' });
  await editor(page, 'Contact').click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(editor(page, 'Name')).toHaveValue('Saved by a press');
  await row(page, `${prefix}2`).getByRole('gridcell').first().click();
  await rowClosed(page);
  await expect(row(page, `${prefix}1`)).toContainText('Saved by a press');
  await editRow(page, `${prefix}2`);
  await expect(editor(page, 'Name')).toHaveValue('Customer 2');
  // Nothing typed, so nothing is asked.
  await search(`${prefix}1`);
  await expect(row(page, `${prefix}2`)).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('the keys open the menu of a row, and its editors', async ({ page }) => {
  await open(page, '/system/en/customers?q=DEMO');
  await row(page, 'DEMO').getByRole('gridcell').first().click();
  await expect(page.locator('.gn-cell-row-editing')).toHaveCount(0);
  await page.keyboard.press('Shift+F10');
  await expect(page.locator('[data-id="action-row-view"]')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /^(Edit|Delete)$/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(editor(page, 'Name')).toBeFocused();
  await page.keyboard.press('Escape');
  await rowClosed(page);
});

test('somebody else was faster: the text stays until their version is loaded', async ({ page }) => {
  const code = uniqueCode('V').toUpperCase();
  const { id, version } = await call(page, 'post', '/customers', { code, name: 'First', contact: null });
  await open(page, `/system/en/customers?q=${code}`);
  await editRow(page, code);
  await editor(page, 'Name').fill('Mine');
  await call(page, 'put', `/customers/${id}`, { name: 'Theirs', contact: null, version });
  await page.keyboard.press('Enter');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-cancel').click();
  await expect(editor(page, 'Name')).toHaveValue('Mine');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(editor(page, 'Name')).toHaveValue('Theirs');
  await editor(page, 'Name').fill('Mine after theirs');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(row(page, code)).toContainText('Mine after theirs');
});

test('no answer: the row stays open with its text', async ({ page }) => {
  const code = uniqueCode('N').toUpperCase();
  await open(page, '/system/en/customers');
  await page.route('**/api/system/customers', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
  await page.getByTestId('action-new').click();
  await editor(page, 'Code').fill(code);
  await editor(page, 'Name').fill('Offline');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();
  await expect(editor(page, 'Name')).toHaveValue('Offline');
  await page.unroute('**/api/system/customers');
  await page.keyboard.press('Enter');
  await rowClosed(page);
});

test('a record opens over the list, which can still be searched, and the address names it', async ({ page }) => {
  const [first, second] = [uniqueCode('A').toUpperCase(), uniqueCode('B').toUpperCase()];
  for (const code of [first, second]) await call(page, 'post', '/customers', { code, name: `Customer ${code}`, contact: null });
  await open(page, `/system/en/customers?q=${first}`);
  await expect(row(page, first)).toBeVisible();
  await expectOverTheList(page, () => openRow(page, first), 'action-edit');
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();
  await expect(page).toHaveURL(/\/customers\?q=\w+&open=\d+$/);
  await page.reload();
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();

  // A search keeps the panel, and closing it waits for an answer about text that is not saved.
  await page.getByTestId('search').fill(second);
  await page.getByTestId('search').press('Enter');
  await expect(row(page, second)).toBeVisible();
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await openRow(page, second);
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
  await page.getByTestId('action-close-panel').click();
  await expect(panel(page)).toHaveCount(0);
  await page.goBack();
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
});

test('closing a record asks first when something is not saved', async ({ page }) => {
  const code = uniqueCode('X').toUpperCase();
  const { id } = await call(page, 'post', '/customers', { code, name: 'Customer', contact: null });
  await open(page, `/system/en/customers?q=${code}&open=${id}`);
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL(`/system/en/customers?q=${code}`);
});

test('the list has pages', async ({ page }) => {
  const prefix = uniqueCode('Q').toUpperCase();
  const codeOf = (n: number) => `${prefix}${String(n).padStart(2, '0')}`;
  for (let n = 1; n <= 51; n++) await call(page, 'post', '/customers', { code: codeOf(n), name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  await page.getByTestId('action-next').click();
  await expect(page).toHaveURL(`/system/en/customers?q=${prefix}&page=2`);
  await expect(row(page, codeOf(51))).toBeVisible();
});

test('a customer that does not exist says so in the panel', async ({ page }) => {
  await open(page, '/system/en/customers?open=999999');
  await expect(page.getByTestId('record-panel').getByTestId('record-missing')).toContainText('This record does not exist');
});

test('a pressed row is marked, and opens nothing', async ({ page }) => {
  await open(page, '/system/en/customers');
  const first = page.locator('.gn-row').first();
  const colour = () => first.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await colour()).toBe('rgba(0, 0, 0, 0)');
  await first.getByRole('gridcell').nth(1).click();
  await page.mouse.move(0, 0);
  await expect.poll(colour).not.toBe('rgba(0, 0, 0, 0)');
  await expect(panel(page)).toHaveCount(0);
});
