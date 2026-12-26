import { expect, type Page, test } from '@playwright/test';
import { call, cell, cellEditor, confirmSave, expectChosen, open, openMenu, row, rowEntry, saveTable, typeInto, uniqueCode } from './session';

// One menu for all of them, so they take turns.
test.describe.configure({ mode: 'default' });
test.beforeEach(({ page }) => open(page, '/system/en/menu'));

async function act(page: Page, code: string, action: string) {
  await openMenu(page, page.locator(`[data-row-id$=":${code}"]`));
  await rowEntry(page, action).click();
}
/** With the button above the tree, which acts on the chosen row. It waits for Save. */
async function remove(page: Page, code: string) {
  await page.locator(`[data-row-id$=":${code}"]`).getByRole('gridcell').first().click();
  await page.getByTestId('action-list-delete').click();
}
const codes = (page: Page) => page.locator('[data-row-id]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);

test('AC-5, AC-14 areas and groups are added at their place, moved and deleted', async ({ page }) => {
  const area = uniqueCode('S_').toUpperCase();
  const group = uniqueCode('S_').toUpperCase();
  // Nothing is chosen, so it is an area at the end.
  await page.getByTestId('action-new').click();
  await expect.poll(async () => (await codes(page)).at(-1)).toBe('AREA:#1');
  await expectChosen(page, 'AREA:#1', 'name');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByText('Name is required')).toBeVisible();
  // Only the cells that can be corrected are marked, and not those of other rows.
  await expect(page.locator('.gn-cell-invalid')).toHaveCount(2);
  await typeInto(page, 'AREA:#1', 'name', 'Tools');
  await cell(page, 'AREA:#1', 'code').click();
  await page.keyboard.type('TOOLS');
  await page.keyboard.press('Enter');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByText('Contains a character that is not allowed, or starts or ends wrongly.')).toBeVisible();
  await typeInto(page, 'AREA:#1', 'code', area);
  await cell(page, 'AREA:#1', 'icon').dblclick();
  // The last choice, of a list that would not fit below its cell.
  await page.getByRole('option', { name: 'Star' }).click();
  await expect(cell(page, 'AREA:#1', 'icon')).toHaveText('Star');
  await saveTable(page);
  await expect(row(page, `AREA:${area}`)).toContainText('Tools');
  await expect(row(page, `AREA:${area}`)).toContainText('Star');
  await expect.poll(async () => (await codes(page)).at(-1)).toBe(`AREA:${area}`);

  await act(page, area, 'up');
  await expect.poll(async () => (await codes(page)).at(-1)).toBe('AREA:ADM');

  // The chosen area gets the new group, which is given up, and then two of them, saved together.
  await cell(page, `AREA:${area}`, 'code').click();
  await expect(page.getByTestId('action-new')).toHaveAttribute('title', 'New group in Tools');
  await page.getByTestId('action-new').click();
  await expect(cell(page, 'GROUP:#2', 'parentCode')).toHaveText('Tools');
  await page.getByTestId('action-list-delete').click();
  await expect(row(page, 'GROUP:#2')).toHaveCount(0);
  await cell(page, `AREA:${area}`, 'code').click();
  await page.getByTestId('action-new').click();
  await typeInto(page, 'GROUP:#3', 'name', 'Second');
  await typeInto(page, 'GROUP:#3', 'code', `${group}B`);
  await cell(page, `AREA:${area}`, 'code').click();
  await page.getByTestId('action-new').click();
  await typeInto(page, 'GROUP:#4', 'name', 'Third');
  await typeInto(page, 'GROUP:#4', 'code', group);
  // They stay in sight below their area when that is closed.
  await page.getByTestId(`fold-${area}`).click();
  await expect(row(page, 'GROUP:#4')).toBeVisible();
  await saveTable(page);
  // The level that holds them opens by itself.
  await expect.poll(async () => (await codes(page)).filter((key) => key?.startsWith(`GROUP:${group}`))).toEqual([`GROUP:${group}B`, `GROUP:${group}`]);

  // Deleting waits for Save, and is taken back in the menu of the row, which else has only the way to read it.
  await act(page, area, 'delete');
  await expect(row(page, `AREA:${area}`).locator('[data-draft=deleted]').first()).toBeVisible();
  await expect(page.getByTestId('action-table-save')).toHaveText('Save (1)');
  await cell(page, `AREA:${area}`, 'name').click();
  await page.keyboard.type('x');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await openMenu(page, row(page, `AREA:${area}`));
  await expect(page.getByRole('menuitem').filter({ has: page.locator('svg') })).toHaveText(['Keep this row after all', 'Detail']);
  await rowEntry(page, 'undo').click();
  await expect(page.getByTestId('action-table-discard')).toBeDisabled();

  await act(page, area, 'delete');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByRole('alertdialog')).toContainText('Save and delete 1 row?');
  await confirmSave(page);
  await expect(page.getByText('This still holds something.').first()).toBeVisible();
  await expect(row(page, `AREA:${area}`)).toBeVisible();
  // Together with what it holds.
  for (const code of [group, `${group}B`]) await remove(page, code);
  await saveTable(page);
  for (const key of [`GROUP:${group}`, `GROUP:${group}B`, `AREA:${area}`]) await expect(row(page, key)).toHaveCount(0);
  await expect(page.getByText('This still holds something.')).toHaveCount(0);
});

test('entries of the product are renamed and hidden in one save, and go back to standard', async ({ page }) => {
  await page.getByTestId('fold-MDM').click();
  const companies = row(page, 'GROUP:MDM_CMP');
  const saved: unknown[] = [];
  page.on('request', (one) => { if (one.url().endsWith('/api/system/menu/changes')) saved.push(one.postDataJSON()); });
  await typeInto(page, 'GROUP:MDM_CMP', 'name', 'Business partners');
  const shown = page.getByTestId('shown-MDM_CMP');
  await shown.click();
  await expect(shown).not.toBeChecked();
  // Space on the cell does the same.
  await page.keyboard.press('Space');
  await expect(shown).toBeChecked();
  await page.keyboard.press('Space');
  await expect(shown).not.toBeChecked();
  await page.getByTestId('shown-MDM_LOC').click();
  await expect(page.getByTestId('action-table-save')).toHaveText('Save (2)');
  expect(saved).toEqual([]);

  // What saves at once rests meanwhile, and a closed level does not hide what waits.
  await openMenu(page, companies);
  for (const entry of ['up', 'down']) await expect(rowEntry(page, entry)).toHaveClass(/disabled/);
  await page.keyboard.press('Escape');
  await page.getByTestId('fold-MDM').click();
  await expect(companies).toBeVisible();
  await expect(row(page, 'GROUP:MDM_FIN')).toHaveCount(0);

  await saveTable(page);
  expect(saved).toHaveLength(1);
  expect((saved[0] as { changed: object[] }).changed).toEqual([
    { kind: 'GROUP', code: 'MDM_CMP', version: null, name: 'Business partners', hidden: true }, { kind: 'GROUP', code: 'MDM_LOC', version: null, hidden: true },
  ]);
  await page.reload();
  await page.getByTestId('fold-MDM').click();
  await expect(companies).toContainText('Business partners');
  await expect(shown).not.toBeChecked();
  for (const code of ['MDM_CMP', 'MDM_LOC']) {
    await act(page, code, 'standard');
    await expect(page.getByTestId(`shown-${code}`)).toBeChecked();
  }
  await expect(companies).toContainText('Companies');
});

test('a row that somebody else changed first is named, and nothing is saved', async ({ page }) => {
  await page.getByTestId('fold-MDM').click();
  await typeInto(page, 'GROUP:MDM_CMP', 'name', 'Mine');
  await typeInto(page, 'GROUP:MDM_LOC', 'name', 'Also mine');
  await call(page, 'put', '/menu/GROUP/MDM_LOC', { version: null, name: 'Theirs' });
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByTestId('table-refusals')).toContainText('Also mine');
  await expect(row(page, 'GROUP:MDM_CMP')).toContainText('Mine');
  await page.getByRole('button', { name: 'Load the new version' }).click();
  await page.getByTestId('action-confirm').click();
  await expect(row(page, 'GROUP:MDM_LOC')).toContainText('Theirs');
  await expect(page.getByTestId('action-table-save')).toHaveText('Save (1)');
  await saveTable(page);
  // One after the other: the menu of a row keeps the state it was opened in, and it is grey while something is saved.
  await act(page, 'MDM_CMP', 'standard');
  await expect(row(page, 'GROUP:MDM_CMP')).toContainText('Companies');
  await act(page, 'MDM_LOC', 'standard');
  await expect(row(page, 'GROUP:MDM_LOC')).toContainText('Places');
});

test('AC-16 an entry opens beside the tree to read', async ({ page }) => {
  const area = uniqueCode('S_').toUpperCase();
  await page.getByTestId('action-new').click();
  await typeInto(page, 'AREA:#1', 'name', 'Panel');
  await typeInto(page, 'AREA:#1', 'code', area);
  await saveTable(page);
  await act(page, area, 'detail');
  await expect(page).toHaveURL(new RegExp(`/menu\\?open=AREA\\.${area}$`));
  await expect(page.getByTestId('record-panel')).toContainText('Main name');
  // It is only read: everything it has can be changed in the table.
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await page.getByTestId('action-close-panel').click();
  await cell(page, `AREA:${area}`, 'names').dblclick();
  await cellEditor(page, 'Names in other languages').fill('Khung');
  await page.keyboard.press('Enter');
  await expect(cell(page, `AREA:${area}`, 'names')).toHaveText('vi: Khung');
  await saveTable(page);
  await act(page, area, 'detail');
  await expect(page.getByTestId('record-panel')).toContainText('vi: Khung');
  // The state of an entry is for developers only.
  await expect(page.getByRole('columnheader', { name: 'State' })).toHaveCount(0);
  // It lies over the buttons of the list.
  await page.getByTestId('action-close-panel').click();
  await remove(page, area);
  await saveTable(page);
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
  await expect(row(page, `AREA:${area}`)).toHaveCount(0);

  await page.goto('/system/en/menu?open=GROUP.NOBODY');
  await expect(page.getByTestId('record-panel')).toContainText('This record does not exist');
});

test('AC-15 a row is dragged to another place of its level, and into another group', async ({ page }) => {
  const order = async (kind: string) => (await codes(page)).filter((key) => key?.startsWith(kind));
  const drag = async (from: string, to: string, below: number) => {
    // The grid scrolls, and the mouse reaches only what is in sight.
    await row(page, to).scrollIntoViewIfNeeded();
    await row(page, from).scrollIntoViewIfNeeded();
    const handle = (await row(page, from).locator('.gn-row-drag').boundingBox())!;
    const target = (await row(page, to).boundingBox())!;
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + 40, target.y + target.height * 0.5, { steps: 8 });
    await page.mouse.move(target.x + 40, target.y + target.height * below, { steps: 4 });
    await page.mouse.up();
  };
  await page.getByTestId('fold-MDM').click();
  await page.getByTestId('fold-MDM_LOC').click();
  await expect.poll(() => order('PROGRAM')).toEqual(expect.arrayContaining(['PROGRAM:MDM_LOC_LCN', 'PROGRAM:MDM_LOC_CTY']));
  const before = await order('PROGRAM:MDM_LOC');
  await drag('PROGRAM:MDM_LOC_CTY', 'PROGRAM:MDM_LOC_LCN', 0.1);
  await expect.poll(async () => (await order('PROGRAM:MDM_LOC'))[0]).toBe('PROGRAM:MDM_LOC_CTY');

  // Below a closed group: to its end.
  await drag('PROGRAM:MDM_LOC_CTY', 'GROUP:MDM_FIN', 0.9);
  await page.getByTestId('fold-MDM_LOC').click();
  await page.getByTestId('fold-MDM_FIN').click();
  await expect.poll(async () => (await order('PROGRAM')).at(-1)).toBe('PROGRAM:MDM_LOC_CTY');
  await act(page, 'MDM_LOC_CTY', 'standard');
  await page.getByTestId('fold-MDM_LOC').click();
  await expect.poll(() => order('PROGRAM:MDM_LOC')).toEqual(before);
});

test('AC-16 the group of a screen is chosen in a tree of areas, with the mouse or the search', async ({ page }) => {
  await open(page, '/system/en/menu?open=PROGRAM.MDM_FIN_BNK');
  await page.getByTestId('action-close-panel').click();
  const holder = cell(page, 'PROGRAM:MDM_FIN_BNK', 'parentCode');
  await holder.dblclick();
  const node = (name: string) => page.getByRole('treeitem', { name, exact: true });
  // The area that holds it is open already, the others are not. An area itself cannot be chosen.
  await expect(node('Money')).toHaveAttribute('aria-selected', 'true');
  await expect(node('Logs')).toHaveCount(0);
  await node('Administration').click();
  await node('Organisation').click();
  await expect(holder).toHaveText('Organisation');
  await holder.dblclick();
  await cellEditor(page, 'Area or group').fill('places');
  await expect(page.getByRole('treeitem')).toHaveCount(2);
  await node('Places').click();
  await expect(holder).toHaveText('Places');
  await saveTable(page);
  const keys = async () => (await codes(page)).filter((key) => key?.startsWith('PROGRAM:MDM_FIN_BNK') || /^GROUP:MDM_(CMP|LOC|FIN)$/.test(key ?? ''));
  // The group that has it now opened by itself, and it stands last there.
  await expect.poll(keys).toEqual(['GROUP:MDM_CMP', 'GROUP:MDM_LOC', 'PROGRAM:MDM_FIN_BNK', 'GROUP:MDM_FIN']);
  await expect(row(page, 'PROGRAM:MDM_FIN_BNK')).toContainText('Places');
  await act(page, 'MDM_FIN_BNK', 'standard');
  await expect.poll(keys).toEqual(['GROUP:MDM_CMP', 'GROUP:MDM_LOC', 'GROUP:MDM_FIN', 'PROGRAM:MDM_FIN_BNK']);
});

test('a press on a row still counts when the rows get another order meanwhile', async ({ page }) => {
  // The change is saved at once, and the list hears of it only during the press.
  await page.route('**/api/system/menu', async (route) => {
    if (route.request().method() === 'GET') await new Promise((done) => { setTimeout(done, 600); });
    await route.continue();
  });
  // The first look at the menu is over, so the next answer is the one after the change.
  await page.waitForLoadState('networkidle');
  const before = await codes(page);
  const answer = page.waitForResponse((one) => one.url().endsWith('/api/system/menu') && one.request().method() === 'GET');
  await act(page, 'OCE', 'up');
  await page.getByTestId('fold-MDM').hover();
  await page.mouse.down();
  await answer;
  await page.waitForTimeout(200);
  await page.mouse.up();
  await expect(row(page, 'GROUP:MDM_CMP')).toBeVisible();
  await expect.poll(async () => (await codes(page))[0]).toBe('AREA:OCE');
  await page.getByTestId('fold-MDM').click();
  await act(page, 'OCE', 'standard');
  await expect.poll(() => codes(page)).toEqual(before);
});

test('AC-10 a name is written in a chosen language, and shown in the language of the reader, or else the main one', async ({ page }) => {
  // One that no other test reads by its name.
  const bank = 'PROGRAM:MDM_FIN_BNK';
  const find = async () => { await page.getByTestId('search').fill('MDM_FIN_BNK'); await page.getByTestId('search').press('Enter'); };
  await find();
  const standard = (await cell(page, bank, 'names').textContent())!;
  await call(page, 'put', '/menu/PROGRAM/MDM_FIN_BNK', { version: null, names: { vi: 'Ngân hàng' } });
  await page.reload();
  await find();
  const names = cell(page, bank, 'names');
  await names.dblclick();
  const name = cellEditor(page, 'Names in other languages');
  const language = cellEditor(page, 'Language');
  const choose = async (one: string) => { await language.click(); await page.getByRole('option', { name: one, exact: true }).click(); };
  await expect(language).toHaveText('Tiếng Việt');
  await expect(name).toHaveValue('Ngân hàng');
  await name.fill('Quỹ');
  // Each keeps its text while the other one is shown, and one save takes both.
  await choose('English');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('');
  await name.fill('Funds');
  await choose('Tiếng Việt');
  await expect(name).toHaveValue('Quỹ');
  // The same with the keys only.
  await page.keyboard.press('Shift+Tab');
  await expect(language).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('Funds');
  await page.keyboard.press('Enter');
  await saveTable(page);
  for (const part of ['vi: Quỹ', 'en: Funds']) await expect(row(page, bank)).toContainText(part);
  await names.dblclick();
  await choose('English');
  await name.fill('');
  await page.keyboard.press('Enter');
  await saveTable(page);
  await expect(row(page, bank)).not.toContainText('en:');
  await expect(row(page, bank)).toContainText('Bank accounts');
  await page.goto('/system/vi/menu?open=PROGRAM.MDM_FIN_BNK');
  await expect(row(page, bank)).toContainText('Quỹ');
  await call(page, 'delete', '/menu/PROGRAM/MDM_FIN_BNK');
  await page.reload();
  // The own names are gone, so that of the product counts again.
  await expect(cell(page, bank, 'names')).toHaveText(standard);
});

test('AC-30 a group and a screen have an icon only when one is chosen', async ({ page }) => {
  await open(page, '/system/en/menu?open=PROGRAM.MDM_FIN_BNK');
  await page.getByTestId('action-close-panel').click();
  const entries = ['GROUP:MDM_FIN', 'PROGRAM:MDM_FIN_BNK'];
  const choose = async (key: string, name: string) => { await cell(page, key, 'icon').dblclick(); await page.getByRole('option', { name, exact: true }).click(); };
  const drawn = (key: string) => cell(page, key, 'name').locator('svg.lucide-star');
  for (const key of entries) {
    await expect(cell(page, key, 'icon')).toHaveText('');
    await choose(key, 'Star');
    await expect(cell(page, key, 'icon')).toHaveText('Star');
  }
  await saveTable(page);
  for (const key of entries) await expect(drawn(key)).toHaveCount(1);
  await choose('GROUP:MDM_FIN', 'No icon');
  await saveTable(page);
  await page.reload();
  await page.getByTestId('fold-MDM').click();
  await page.getByTestId('fold-MDM_FIN').click();
  await expect(drawn('PROGRAM:MDM_FIN_BNK')).toHaveCount(1);
  await expect(drawn('GROUP:MDM_FIN')).toHaveCount(0);
  // An area always has one.
  await cell(page, 'AREA:MDM', 'icon').dblclick();
  await expect(page.getByRole('option', { name: 'Star', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'No icon', exact: true })).toHaveCount(0);
  for (const key of entries) await call(page, 'delete', `/menu/${key.replace(':', '/')}`);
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
