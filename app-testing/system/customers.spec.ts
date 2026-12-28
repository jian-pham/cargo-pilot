import { expect, type Page, test } from '@playwright/test';
import { call, cell, cellEditor, confirmSave, DB_HOST, DB_PASSWORD, expectChosen, expectOverTheList, open, openMenu, openRow, panel, row, rowEntry, typeInto, uniqueCode } from './session';

const saveTable = (page: Page) => page.getByTestId('action-table-save');
const drafts = (page: Page) => page.locator('.gn-pane-center [role=row]:has([data-draft])');
/** What is wrong and has no cell to say it. */
const refusals = (page: Page) => page.getByTestId('table-refusals').getByRole('listitem');
/** The cells that are marked as wrong. Their reasons are not said again above the table. */
const wrong = (page: Page) => page.locator('[data-refused]');
const search = async (page: Page, text: string) => { await page.getByTestId('search').fill(text); await page.getByTestId('search').press('Enter'); };
/** What the grid says at the wrong cell that it went to. */
const tip = (page: Page) => page.locator('.gn-tooltip-error');
/** So many customers, with codes that begin alike, and what the backend has of them. */
async function customers(page: Page, letter: string, count: number) {
  const prefix = uniqueCode(letter).toUpperCase();
  const made = [];
  for (let n = 1; n <= count; n++) made.push(await call(page, 'post', '/customers', { code: `${prefix}${n}`, name: `Customer ${n}`, contact: null }));
  const kept = async () => ((await call(page, 'get', `/customers?q=${prefix}`)) as { name: string; contact: string | null }[]).map(({ name, contact }) => [name, contact]);
  return { prefix, made, kept };
}

test('a new row keeps the keyboard when the list arrives after it', async ({ page }) => {
  await open(page, '/system/en/log');
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/api\/system\/customers\?/, async (route) => { await held; await route.continue(); });
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Customers' }).click();
  await expect(page.getByRole('heading', { name: 'Customers', level: 1 })).toBeVisible();
  await page.getByTestId('action-new').click();
  await expect(saveTable(page)).toHaveText('Save (1)');
  release();
  // Any of the list: which ones are near the top depends on what other tests have made.
  await expect(page.locator('.gn-pane-center [data-row-id]:not([data-row-id^="new-"])').filter({ visible: true }).first()).toBeVisible();
  await expectChosen(page, 'new-1', 'code');
  await page.keyboard.type('X');
  await expect(cellEditor(page, 'Code')).toBeFocused();
});

test('new rows and a save move nothing but the rows', async ({ page }) => {
  const { prefix } = await customers(page, 'F', 13);
  /** Where everything around the rows stands, and how wide the columns are. */
  const places = () => page.evaluate(() => ['[data-list]', '[data-testid=action-new]', '[data-testid=action-table-discard]', '[data-testid=action-table-save]', '[role=columnheader]']
    .flatMap((name) => [...document.querySelectorAll(name)].map((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return [name, x, y, width, height].join(' '); })));
  const scrolls = () => page.locator('.gn-scroller').evaluate((box) => box.scrollHeight > box.clientHeight);
  // Nothing is found, so the table is empty, and a new row is the first in it.
  await open(page, `/system/en/customers?q=${prefix}-NONE`);
  await expect(page.getByText('No customer matches')).toBeVisible();
  // The tab has faded in.
  await page.getByRole('tabpanel').evaluate((tab) => Promise.all(tab.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  const empty = await places();
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  expect(await places()).toEqual(empty);
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();

  await search(page, prefix);
  await expect(row(page, `${prefix}1`)).toBeVisible();
  const before = await places();
  expect(before).toEqual(empty);
  expect(await scrolls()).toBe(false);
  for (let n = 1; n <= 3; n++) {
    await page.getByTestId('action-new').click();
    await expect(saveTable(page)).toHaveText(`Save (${n})`);
    if (n < 3) expect(await places()).toEqual(before);
  }
  // The 16th row brings the scrollbar. Only the columns make room for it, and they reach it.
  await expect.poll(scrolls).toBe(true);
  const around = (all: string[]) => all.filter((place) => !place.startsWith('[role=columnheader]'));
  expect(around(await places())).toEqual(around(before));
  await expect.poll(() => page.locator('.gn-scroller').evaluate((box) => [box.offsetWidth > box.clientWidth, box.scrollWidth - box.clientWidth])).toEqual([true, 0]);
  await page.getByTestId('action-table-discard').click();
  await page.getByTestId('action-confirm').click();
  await typeInto(page, `${prefix}1`, 'name', 'Saved');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  expect(await places()).toEqual(before);
});

test('the heading of the chosen column does not flash when a row is added', async ({ page }) => {
  const { prefix } = await customers(page, 'H', 1);
  await open(page, `/system/en/customers?q=${prefix}`);
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  /** The colours that the heading has from the press on, in each frame. */
  const colours = page.evaluate(async () => {
    const seen = new Set<string>();
    for (const start = performance.now(); performance.now() - start < 1000; await new Promise(requestAnimationFrame)) {
      const heading = document.querySelector('.gn-header-active');
      seen.add(heading ? getComputedStyle(heading).backgroundColor : 'none');
    }
    return [...seen];
  });
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-2', 'code');
  expect(await colours).toHaveLength(1);
});

test('cells are edited one by one, and all changes are saved together', async ({ page }) => {
  const { prefix, kept } = await customers(page, 'C', 2);
  await open(page, `/system/en/customers?q=${prefix}`);
  await expect(saveTable(page)).toBeDisabled();
  // Which columns must be filled in is seen before anything is typed.
  await expect(page.getByRole('columnheader').filter({ has: page.locator('.gn-required:visible') })).toHaveText([/^Code/, /^Name/]);

  // Typing on a cell starts its editor, and only that one. The code of a customer never changes.
  await cell(page, `${prefix}1`, 'name').click();
  await page.keyboard.type('First');
  await expect(page.locator('.gn-editor')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await page.keyboard.type('first@example.com');
  await page.keyboard.press('Enter');
  await cell(page, `${prefix}1`, 'code').click();
  await page.keyboard.type('X');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await typeInto(page, `${prefix}2`, 'contact', 'second@example.com');

  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-1', 'code');
  await page.keyboard.type(`${prefix}3`.toLowerCase());
  await page.keyboard.press('Tab');
  await page.keyboard.type('Third');
  await page.keyboard.press('Enter');

  await expect(drafts(page)).toHaveCount(3);
  await expect(saveTable(page)).toHaveText('Save (3)');
  expect(await kept()).toEqual([['Customer 1', null], ['Customer 2', null]]);
  let calls = 0;
  page.on('request', (request) => { if (request.method() !== 'GET' && request.url().includes('/customers')) calls++; });
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('3 rows saved.')).toBeVisible();
  await expect(drafts(page)).toHaveCount(0);
  await expect(row(page, `${prefix}3`)).toContainText('Third');
  expect(calls).toBe(1);
  expect(await kept()).toEqual([['First', 'first@example.com'], ['Customer 2', 'second@example.com'], ['Third', null]]);

  // Save, by the button or the key, takes along the cell that is still open.
  await cell(page, `${prefix}1`, 'name').dblclick();
  await cellEditor(page, 'Name').fill('By button');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await cell(page, `${prefix}2`, 'name').dblclick();
  await cellEditor(page, 'Name').fill('By key');
  await page.keyboard.press('Control+s');
  await confirmSave(page);
  await expect.poll(async () => (await kept()).map(([name]) => name)).toEqual(['By button', 'By key', 'Third']);
  await expect(drafts(page)).toHaveCount(0);
});

test('cells are pasted from a spreadsheet, cleared and undone', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { prefix, kept } = await customers(page, 'P', 3);
  await open(page, `/system/en/customers?q=${prefix}`);
  await cell(page, `${prefix}1`, 'name').click();
  await page.evaluate(() => navigator.clipboard.writeText('One\tone@example.com\nTwo\ttwo@example.com'));
  await page.keyboard.press('Control+v');
  await expect(saveTable(page)).toHaveText('Save (2)');
  await expect(row(page, `${prefix}2`)).toContainText('Twotwo@example.com');
  await page.keyboard.press('Control+z');
  await expect(drafts(page)).toHaveCount(0);
  await expect(row(page, `${prefix}2`)).toContainText('Customer 2');
  await page.keyboard.press('Control+y');
  await expect(drafts(page)).toHaveCount(2);
  await cell(page, `${prefix}1`, 'contact').click();
  await page.keyboard.press('Delete');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('2 rows saved.')).toBeVisible();
  expect(await kept()).toEqual([['One', null], ['Two', 'two@example.com'], ['Customer 3', null]]);
});

test('changes are taken back: the open cell, one row, or all of them', async ({ page }) => {
  const { prefix } = await customers(page, 'U', 2);
  await open(page, `/system/en/customers?q=${prefix}`);
  await cell(page, `${prefix}1`, 'name').dblclick();
  await cellEditor(page, 'Name').fill('Given up');
  await page.keyboard.press('Escape');
  await expect(row(page, `${prefix}1`)).toContainText('Customer 1');
  await expect(drafts(page)).toHaveCount(0);
  // The old value typed again is no change.
  await typeInto(page, `${prefix}1`, 'name', 'Changed 1');
  await expect(drafts(page)).toHaveCount(1);
  await typeInto(page, `${prefix}1`, 'name', 'Customer 1');
  await expect(drafts(page)).toHaveCount(0);

  await typeInto(page, `${prefix}1`, 'name', 'Changed 1');
  await typeInto(page, `${prefix}2`, 'name', 'Changed 2');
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
  const { prefix } = await customers(page, 'L', 2);
  await open(page, `/system/en/customers?q=${prefix}`);
  await typeInto(page, `${prefix}1`, 'name', 'Kept');
  await search(page, `${prefix}NOBODY`);
  await expect(page.locator('.gn-pane-center [data-row-id]')).toHaveCount(1);
  await expect(row(page, `${prefix}1`)).toContainText('Kept');
  // It can be changed further there.
  await typeInto(page, `${prefix}1`, 'contact', 'kept@example.com');

  await page.getByRole('button', { name: 'Close Customers' }).click();
  await page.getByTestId('action-cancel').click();
  await expect(drafts(page)).toHaveCount(1);
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await search(page, prefix);
  await expect(row(page, `${prefix}1`)).toContainText('Keptkept@example.com');
});

test('the keys open the menu of a row and its cells, and neither they nor a double click its record', async ({ page }) => {
  await open(page, '/system/en/customers?q=DEMO');
  await cell(page, 'DEMO', 'code').click();
  await page.keyboard.press('Shift+F10');
  await expect(rowEntry(page, 'detail')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /^(Edit|Delete)$/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  for (const key of ['Enter', 'F2']) {
    await cell(page, 'DEMO', 'name').click();
    await page.keyboard.press(key);
    await expect(cellEditor(page, 'Name')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.gn-editor')).toHaveCount(0);
  }
  await cell(page, 'DEMO', 'code').click();
  await page.keyboard.press('Enter');
  await cell(page, 'DEMO', 'code').dblclick();
  // An address is pushed a moment later, so what must not come is waited for.
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/customers\?q=DEMO$/);
  await expect(panel(page)).toHaveCount(0);
  await openRow(page, 'DEMO');
  await expect(panel(page).getByRole('heading', { name: 'DEMO' })).toBeVisible();
});

test('one refused row stops all, and is marked at its cell', async ({ page }) => {
  const { prefix, made, kept } = await customers(page, 'V', 2);
  await open(page, `/system/en/customers?q=${prefix}`);
  for (const n of [1, 2]) await typeInto(page, `${prefix}${n}`, 'name', `Mine ${n}`);
  let calls = 0;
  page.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith('/customers/changes')) calls++; });
  await page.getByTestId('action-new').click();
  await page.keyboard.type(`${prefix}1`);
  // The rules of the columns are checked before anything is sent.
  await saveTable(page).click();
  await expect(wrong(page)).toHaveCount(1);
  await expect(refusals(page)).toHaveCount(0);
  expect(calls).toBe(0);
  // The keyboard is in that cell already.
  await expect(tip(page)).toHaveText('Name is required');
  await page.keyboard.type('Same code');
  await page.keyboard.press('Enter');
  await expect(wrong(page)).toHaveCount(0);
  await saveTable(page).click();
  await confirmSave(page);
  await expect(tip(page)).toHaveText('Already in use.');
  await expect(wrong(page)).toHaveCount(1);
  await expect(refusals(page)).toHaveCount(0);
  await expect(drafts(page)).toHaveCount(3);
  expect(await kept()).toEqual([['Customer 1', null], ['Customer 2', null]]);

  // A new row has no record to view, and can be taken away.
  await openMenu(page, row(page, 'new-1'));
  await expect(rowEntry(page, 'detail')).toHaveCount(0);
  await rowEntry(page, 'undo').click();
  await expect(wrong(page)).toHaveCount(0);

  // Somebody else was faster with one of them: only that row takes their values.
  await call(page, 'put', `/customers/${made[0].id}`, { name: 'Theirs', contact: null, version: made[0].version });
  await saveTable(page).click();
  await confirmSave(page);
  await expect(refusals(page)).toHaveText([`${prefix}1: Someone else changed this record.`]);
  await expect(tip(page)).toHaveText('Someone else changed this record.');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-cancel').click();
  await expect(row(page, `${prefix}1`)).toContainText('Mine 1');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(row(page, `${prefix}1`)).toContainText('Theirs');
  await expect(row(page, `${prefix}2`)).toContainText('Mine 2');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
});

test('a save that is refused or fails shakes the table, one that works does not', async ({ page }) => {
  const { prefix } = await customers(page, 'S', 1);
  await open(page, `/system/en/customers?q=${prefix}`);
  await page.evaluate(() => {
    document.body.dataset.shakes = '0';
    document.addEventListener('animationstart', ({ animationName }) => { if (animationName === 'gn-shake') document.body.dataset.shakes = String(Number(document.body.dataset.shakes) + 1); });
  });
  /** Also waits for its end: a shake under way is not started again. */
  const shaken = async (times: number) => {
    await expect(page.locator('body')).toHaveAttribute('data-shakes', String(times));
    await expect(page.locator('.gn-shake')).toHaveCount(0);
  };
  await cell(page, `${prefix}1`, 'name').click();
  await page.keyboard.press('Delete');
  await saveTable(page).click();
  await expect(tip(page)).toHaveText('Name is required');
  await shaken(1);
  await page.keyboard.type('Right');
  await page.keyboard.press('Enter');
  // The backend cannot be reached: no cell is wrong.
  await page.route('**/customers/changes', (route) => route.abort());
  await saveTable(page).click();
  await confirmSave(page);
  await shaken(2);
  await expect(wrong(page)).toHaveCount(0);
  await expect(drafts(page)).toHaveCount(1);
  await page.unroute('**/customers/changes');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  await shaken(2);
});

test('after a refused save the keyboard goes from one wrong cell to the next', async ({ page }) => {
  const { prefix, kept } = await customers(page, 'W', 3);
  await open(page, `/system/en/customers?q=${prefix}`);
  for (const n of [1, 2, 3]) {
    await cell(page, `${prefix}${n}`, 'name').click();
    await page.keyboard.press('Delete');
  }
  await saveTable(page).click();
  await expect(wrong(page)).toHaveCount(3);
  for (const n of [1, 2, 3]) {
    await expect(tip(page)).toHaveText('Name is required');
    await page.keyboard.type(`Right ${n}`);
    await page.keyboard.press(n === 2 ? 'Tab' : 'Enter');
    await expect(cell(page, `${prefix}${n}`, 'name')).toHaveText(`Right ${n}`);
    await expect(wrong(page)).toHaveCount(3 - n);
  }
  await expect(tip(page)).toHaveCount(0);
  await page.keyboard.press('Control+s');
  await confirmSave(page);
  await expect(page.getByText('3 rows saved.')).toBeVisible();
  expect(await kept()).toEqual([['Right 1', null], ['Right 2', null], ['Right 3', null]]);
});

test('another new row takes no message of the refused ones', async ({ page }) => {
  const { prefix } = await customers(page, 'T', 1);
  await open(page, `/system/en/customers?q=${prefix}`);
  await expect(row(page, `${prefix}1`)).toBeVisible();
  await page.getByTestId('action-new').click();
  await saveTable(page).click();
  await expect(tip(page)).toHaveText('Code is required');
  await page.getByTestId('action-new').click();
  await expectChosen(page, 'new-2', 'code');
  await expect(tip(page)).toHaveCount(0);
  // Those that were refused stay marked.
  await expect(wrong(page)).toHaveCount(2);
});

test('no answer: the changes stay', async ({ page }) => {
  const { prefix } = await customers(page, 'N', 1);
  await open(page, `/system/en/customers?q=${prefix}`);
  await page.route('**/api/system/customers/changes', (route) => route.abort());
  await typeInto(page, `${prefix}1`, 'name', 'Offline');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();
  await expect(drafts(page)).toContainText('Offline');
  await page.unroute('**/api/system/customers/changes');
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
});

test('a customer is suspended and activated in its panel', async ({ page }) => {
  const { prefix } = await customers(page, 'S', 1);
  await open(page, `/system/en/customers?q=${prefix}`);
  await openRow(page, `${prefix}1`);
  await page.getByTestId('action-suspend').click();
  await page.getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Suspended')).toBeVisible();
  await page.getByTestId('action-activate').click();
  await expect(page.getByTestId('action-suspend')).toBeVisible();
});

test('the panel of a customer has a tab with the table of its tenants', async ({ page }) => {
  const { prefix } = await customers(page, 'G', 1);
  const code = `${prefix}1`;
  await open(page, `/system/en/customers?q=${prefix}`);
  await openRow(page, code);
  await panel(page).getByTestId('view-tenants').click();
  // The strip of the tabs does not scroll up and down.
  expect(await panel(page).getByRole('tablist').evaluate((strip) => strip.scrollHeight - strip.clientHeight)).toBe(0);
  await expect(panel(page).getByText('This customer has no tenants yet.')).toBeVisible();
  await expect(page.getByTestId('action-suspend')).toBeHidden();

  const tenant = uniqueCode('g');
  await call(page, 'post', '/tenants', {
    code: tenant, name: 'Initech', customerCode: code, country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en',
    packageCode: 'BASIC', startsOn: '2026-01-01', endsOn: null,
    connection: { host: DB_HOST, port: 5432, databaseName: `cargopilot_${tenant}`, username: `cargopilot_${tenant}`, password: DB_PASSWORD, poolSize: 5 },
  });
  await page.reload();
  await expect(panel(page).getByTestId('view-details')).toHaveAttribute('aria-selected', 'true');
  await panel(page).getByTestId('view-tenants').click();
  await expect(panel(page).getByTestId('view-tenants')).toHaveAttribute('aria-selected', 'true');
  const line = panel(page).locator(`.gn-pane-center [data-row-id="${tenant}"]`);
  for (const text of ['Initech', 'Basic', 'Preparing']) await expect(line).toContainText(text);
  await line.getByRole('link', { name: tenant }).click();
  await expect(page).toHaveURL(`/system/en/tenants?customer=${code}&open=${tenant}`);
  await expect(panel(page).filter({ visible: true }).getByRole('heading', { name: tenant })).toBeVisible();
});

test('a record opens over the list, which can still be searched, and the address names it', async ({ page }) => {
  const [first, second] = [uniqueCode('A').toUpperCase(), uniqueCode('B').toUpperCase()];
  for (const code of [first, second]) await call(page, 'post', '/customers', { code, name: `Customer ${code}`, contact: null });
  await open(page, `/system/en/customers?q=${first}`);
  await expect(row(page, first)).toBeVisible();
  await expectOverTheList(page, () => openRow(page, first), 'action-suspend');
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();
  await expect(page).toHaveURL(/\/customers\?q=\w+&open=\d+$/);
  await page.reload();
  await expect(panel(page).getByRole('heading', { name: first })).toBeVisible();

  // It is for reading: what waits in the cells of the list stays there, whatever is opened or closed, and nothing asks.
  await page.getByTestId('search').fill(second);
  await page.getByTestId('search').press('Enter');
  await expect(row(page, second)).toBeVisible();
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await page.getByTestId('action-close-panel').click();
  await expect(panel(page)).toHaveCount(0);
  await typeInto(page, second, 'name', 'Half typed');
  await openRow(page, second);
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
  await page.getByTestId('action-close-panel').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(cell(page, second, 'name')).toHaveText('Half typed');
  await expect(saveTable(page)).toHaveText('Save (1)');
  await page.goBack();
  await expect(panel(page).getByRole('heading', { name: second })).toBeVisible();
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

test('a table whose answer was lost is saved again, and the new row is there once', async ({ page }) => {
  const code = uniqueCode('L').toUpperCase();
  await open(page, `/system/en/customers?q=${code}`);
  const keys: (string | undefined)[] = [];
  await page.route('**/api/system/customers/changes', async (route) => {
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length > 1) return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'code', code);
  await typeInto(page, 'new-1', 'name', 'Saved once');
  await saveTable(page).click();
  await confirmSave(page);
  await expect.poll(() => keys.length).toBe(1);
  await expect(saveTable(page)).toBeEnabled();
  await saveTable(page).click();
  await confirmSave(page);
  await expect(page.getByText('1 row saved.')).toBeVisible();
  expect(keys[1]).toBe(keys[0]);
  expect(await call(page, 'get', `/customers?q=${code}`)).toHaveLength(1);
});
