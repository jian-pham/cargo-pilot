import { expect, type Page, test } from '@playwright/test';
import { call, editor, editRow, expectButtonsOutside, expectOverTheList, open, openMenu, openRow, panel, row, rowClosed, rowEntry, saveRow, uniqueCode } from './session';

const saveTable = (page: Page) => page.getByTestId('action-table-save');
const drafts = (page: Page) => page.locator('.gn-pane-center [role=row]:has([data-draft])');
const refusals = (page: Page) => page.getByTestId('table-refusals').getByRole('listitem');
const search = async (page: Page, text: string) => { await page.getByTestId('search').fill(text); await page.getByTestId('search').press('Enter'); };

test('customers are added and changed in the table, and saved together', async ({ page }) => {
  const prefix = uniqueCode('C').toUpperCase();
  for (const n of [1, 2]) await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null });
  const nothing = () => call(page, 'get', `/customers?q=${prefix}`) as Promise<{ code: string; name: string; contact: string | null }[]>;
  await open(page, `/system/en/customers?q=${prefix}`);
  await expect(saveTable(page)).toBeDisabled();

  await editRow(page, `${prefix}1`);
  await expect(editor(page, 'Name')).toBeFocused();
  await expect(editor(page, 'Code')).toHaveCount(0);
  await expectButtonsOutside(page);
  await editor(page, 'Name').fill('First');
  // Pressing another row keeps what was typed, and Enter does the same.
  await row(page, `${prefix}2`).getByRole('gridcell').first().click();
  await rowClosed(page);
  await editRow(page, `${prefix}2`);
  await editor(page, 'Contact').fill('second@example.com');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await page.getByTestId('action-new').click();
  await expect(editor(page, 'Code')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Code is required')).toBeVisible();
  await editor(page, 'Code').fill(`${prefix}3`);
  await editor(page, 'Name').fill('Third');
  await page.keyboard.press('Enter');
  await rowClosed(page);

  await expect(drafts(page)).toHaveCount(3);
  await expect(saveTable(page)).toHaveText('Save (3)');
  expect((await nothing()).map(({ name, contact }) => [name, contact])).toEqual([['Customer 1', null], ['Customer 2', null]]);
  let calls = 0;
  page.on('request', (request) => { if (request.method() !== 'GET' && request.url().includes('/customers')) calls++; });
  await saveTable(page).click();
  await expect(page.getByText('3 rows saved.')).toBeVisible();
  await expect(drafts(page)).toHaveCount(0);
  await expect(row(page, `${prefix}3`)).toContainText('Third');
  expect(calls).toBe(1);
  expect((await nothing()).map(({ name, contact }) => [name, contact])).toEqual([['First', null], ['Customer 2', 'second@example.com'], ['Third', null]]);

  // Save while a row is open takes that row along, and so do the keys.
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('First again');
  await saveRow(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('First by key');
  await page.keyboard.press('Control+s');
  await expect.poll(async () => (await nothing())[0]!.name).toBe('First by key');
  await expect(drafts(page)).toHaveCount(0);
});

test('changes are taken back: the open row, one row, or all of them', async ({ page }) => {
  const prefix = uniqueCode('U').toUpperCase();
  for (const n of [1, 2]) await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  const change = async (n: number, name: string) => { await editRow(page, `${prefix}${n}`); await editor(page, 'Name').fill(name); await page.keyboard.press('Enter'); await rowClosed(page); };
  await change(1, 'Changed 1');
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('Given up');
  await page.getByTestId('action-list-cancel').click();
  await rowClosed(page);
  await expect(row(page, `${prefix}1`)).toContainText('Changed 1');
  // The old value typed again is no change.
  await change(1, 'Customer 1');
  await expect(drafts(page)).toHaveCount(0);

  await change(1, 'Changed 1');
  await change(2, 'Changed 2');
  await openMenu(page, row(page, `${prefix}1`));
  await rowEntry(page, 'undo').click();
  await expect(row(page, `${prefix}1`)).toContainText('Customer 1');
  await expect(saveTable(page)).toHaveText('Save (1)');
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-cancel').click();
  await expect(drafts(page)).toHaveCount(1);
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();
  await expect(drafts(page)).toHaveCount(0);
  await expect(row(page, `${prefix}2`)).toContainText('Customer 2');
  await expect(saveTable(page)).toBeDisabled();
});

test('changes stay in sight in another search, and closing the page asks first', async ({ page }) => {
  const prefix = uniqueCode('L').toUpperCase();
  for (const n of [1, 2]) await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null });
  await open(page, `/system/en/customers?q=${prefix}`);
  await editRow(page, `${prefix}1`);
  await editor(page, 'Name').fill('Half typed');
  // An open row is still left only after a question.
  await search(page, `${prefix}2`);
  await page.getByTestId('action-cancel').click();
  await expect(editor(page, 'Name')).toHaveValue('Half typed');
  // A right click elsewhere neither keeps nor gives up what was typed. In an editor the browser has its own menu.
  await row(page, `${prefix}2`).getByRole('gridcell').first().click({ button: 'right' });
  await editor(page, 'Contact').click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(2);
  await expect(row(page, `${prefix}1`)).toContainText('Half typed');
  await search(page, `${prefix}NOBODY`);
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Close Customers' }).click();
  await page.getByTestId('action-cancel').click();
  await expect(drafts(page)).toHaveCount(1);
  await saveTable(page).click();
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await search(page, prefix);
  await expect(row(page, `${prefix}1`)).toContainText('Half typed');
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

test('one refused row stops all, and is named with its field', async ({ page }) => {
  const prefix = uniqueCode('V').toUpperCase();
  const made = [];
  for (const n of [1, 2]) made.push(await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null }));
  await open(page, `/system/en/customers?q=${prefix}`);
  for (const n of [1, 2]) {
    await editRow(page, `${prefix}${n}`);
    await editor(page, 'Name').fill(`Mine ${n}`);
    await page.keyboard.press('Enter');
    await rowClosed(page);
  }
  await page.getByTestId('action-new').click();
  await editor(page, 'Code').fill(`${prefix}1`);
  await editor(page, 'Name').fill('Same code');
  await saveRow(page);
  await expect(refusals(page)).toHaveText([`${prefix}1 · Code: Already in use.`]);
  await expect(page.locator('[data-refused]')).toHaveCount(1);
  await expect(drafts(page)).toHaveCount(3);
  expect((await call(page, 'get', `/customers?q=${prefix}`)).map((c: { name: string }) => c.name)).toEqual(['Customer 1', 'Customer 2']);

  // A new row has no record to view, and can be taken away.
  await openMenu(page, drafts(page).first());
  await expect(rowEntry(page, 'view')).toHaveCount(0);
  await rowEntry(page, 'undo').click();
  await expect(refusals(page)).toHaveCount(0);

  // Somebody else was faster with one of them: only that row takes their values.
  await call(page, 'put', `/customers/${made[0].id}`, { name: 'Theirs', contact: null, version: made[0].version });
  await saveTable(page).click();
  await expect(refusals(page)).toHaveText([`${prefix}1: Someone else changed this record.`]);
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-cancel').click();
  await expect(row(page, `${prefix}1`)).toContainText('Mine 1');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(row(page, `${prefix}1`)).toContainText('Theirs');
  await expect(row(page, `${prefix}2`)).toContainText('Mine 2');
  await saveTable(page).click();
  await expect(page.getByText('1 row saved.')).toBeVisible();
});

test('no answer: the changes stay', async ({ page }) => {
  const code = uniqueCode('N').toUpperCase();
  await open(page, '/system/en/customers');
  await page.route('**/api/system/customers/changes', (route) => route.abort());
  await page.getByTestId('action-new').click();
  await editor(page, 'Code').fill(code);
  await editor(page, 'Name').fill('Offline');
  await saveRow(page);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();
  await expect(drafts(page)).toContainText('Offline');
  await page.unroute('**/api/system/customers/changes');
  await saveTable(page).click();
  await expect(page.getByText('1 row saved.')).toBeVisible();
});

test('a customer is suspended and activated in its panel', async ({ page }) => {
  const code = uniqueCode('S').toUpperCase();
  await call(page, 'post', '/customers', { code, name: 'Northwind', contact: 'owner@northwind.example' });
  await open(page, `/system/en/customers?q=${code}`);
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
