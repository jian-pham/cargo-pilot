import { expect, type Page, test } from '@playwright/test';
import { call, cell, confirmSave, expectChosen, open, openMenu, openRow, panel, programCode, row, rowEntry, saveTable, typeInto } from './session';

// They change the same programs, so they take turns.
test.describe.configure({ mode: 'default' });

test('a program is found below its area and group, read, and renamed in its cell', async ({ page }) => {
  await open(page, '/system/en/programs');
  // A tree that is closed at first. An area is only a heading, so it has no menu, no editors and no switch.
  await expect(row(page, 'AREA:MDM').first()).toBeVisible();
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(0);
  // An area is only a heading here: its menu leads to where it is changed.
  await row(page, 'AREA:MDM').getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menuitem')).toHaveText(['Open in the standard menu']);
  await page.keyboard.press('Escape');
  await cell(page, 'AREA:MDM', 'name').dblclick();
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
  await expect(row(page, 'AREA:MDM').getByRole('switch')).toHaveCount(0);
  // A double click or Enter on a heading opens what is below it, or closes it.
  await expect(row(page, 'GROUP:MDM_CMP')).toHaveCount(1);
  await cell(page, 'GROUP:MDM_CMP', 'name').dblclick();
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(0);
  await cell(page, 'AREA:MDM', 'name').dblclick();
  await expect(row(page, 'GROUP:MDM_CMP')).toHaveCount(0);
  await page.getByTestId('search').fill('trade partners');
  await page.getByTestId('search').press('Enter');
  // Only what matches, and the levels that lead to it. Some of it is not built.
  await expect(row(page, 'AREA:ADM')).toHaveCount(0);
  const partners = row(page, 'MDM_CMP_PTN');
  await expect(page.getByTestId('on-MDM_CMP_PTN')).toBeChecked();
  await openRow(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL(/open=MDM_CMP_PTN$/);
  await expect(page.getByTestId('record-panel')).toContainText('partner:write');
  // One of the product is only read there: everything it has can be changed in the table.
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await page.getByTestId('action-close-panel').click();
  await cell(page, 'MDM_CMP_PTN', 'name').click();
  await page.keyboard.press('Delete');
  await page.getByTestId('action-table-save').click();
  await expect(page.getByText('Name is required')).toBeVisible();
  await typeInto(page, 'MDM_CMP_PTN', 'name', 'Trade partners 2');
  await saveTable(page);
  await expect(partners).toContainText('Trade partners 2');
  await typeInto(page, 'MDM_CMP_PTN', 'name', 'Trade partners');
  await saveTable(page);
  await expect(partners).toContainText('Trade partners');
});

test('the panel of a program takes half of the page, and a click on the list closes it', async ({ page }) => {
  await open(page, '/system/en/programs?open=ADM_ORG_USR');
  const shown = page.getByTestId('record-panel');
  const list = page.getByTestId('list-of-panel');
  await expect.poll(async () => (await shown.boundingBox())!.width / (await list.boundingBox())!.width).toBeCloseTo(0.5, 1);
  await shown.click();
  await expect(shown).toBeVisible();
  // The menu of a row belongs to the list, and opens another program in the panel.
  await openRow(page, 'ADM_ORG_ROL');
  await expect(page).toHaveURL(/open=ADM_ORG_ROL$/);
  await expect(shown).toBeVisible();
  await cell(page, 'ADM_ORG_ROL', 'name').click();
  await expect(shown).toHaveCount(0);
  await expect(page).not.toHaveURL(/open=/);
  // Only here: beside any other list the panel keeps its width, and stays.
  await page.goto('/system/en/menu?open=AREA.ADM');
  await expect.poll(async () => (await shown.boundingBox())!.width).toBe(512);
  await cell(page, 'AREA:ADM', 'name').filter({ visible: true }).click();
  await expect(shown).toBeVisible();
  await expect(page).toHaveURL(/open=AREA\.ADM$/);
});

test('a program that a link names is shown in the tree', async ({ page }) => {
  await open(page, '/system/en/programs?open=ADM_ORG_USR');
  await expect(row(page, 'ADM_ORG_USR')).toBeInViewport();
  await page.getByTestId('fold-ADM').click();
  await expect(row(page, 'ADM_ORG_USR')).toHaveCount(0);
});

test('AC-13 programs are turned off and on in the table, and only off asks, once for all of them', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM');
  const sent: unknown[] = [];
  page.on('request', (one) => { if (one.url().endsWith('/programs/changes')) sent.push(one.postDataJSON()); });
  const save = page.getByTestId('action-table-save');
  const partners = page.getByTestId('on-MDM_CMP_PTN');
  const locations = page.getByTestId('on-MDM_LOC_LCN');
  await partners.click();
  await expect(partners).not.toBeChecked();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  // One that is turned back waits no more.
  await partners.click();
  await expect(save).toHaveText('Save');
  await partners.click();
  await save.click();
  await expect(page.getByRole('alertdialog')).toContainText('Turn off Trade partners?');
  await page.getByTestId('action-cancel').click();
  await expect(save).toHaveText('Save (1)');
  await locations.click();
  await save.click();
  await expect(page.getByRole('alertdialog')).toContainText('Turn off 2 programs?');
  await expect(page.getByRole('alertdialog')).toContainText('Trade partners, Locations');
  expect(sent).toEqual([]);
  await page.getByTestId('action-confirm').click();
  await expect(save).toHaveText('Save');
  expect(sent).toHaveLength(1);
  await page.reload();
  for (const one of [partners, locations]) {
    await expect(one).not.toBeChecked();
    await one.click();
  }
  await saveTable(page);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await page.reload();
  for (const one of [partners, locations]) await expect(one).toBeChecked();
});

test('AC-11, AC-12 an entry moved to the first place is first in the menu and in the programs, and each list leads to the other', async ({ page }) => {
  const programs = () => page.locator('[data-row-id^="ADM_ORG_"]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);
  const entries = () => page.locator('[data-row-id^="PROGRAM:ADM_ORG_"]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);
  await open(page, '/system/en/programs?q=ADM_ORG');
  await expect.poll(programs).toEqual(['ADM_ORG_OFC', 'ADM_ORG_USR', 'ADM_ORG_VUS', 'ADM_ORG_ROL']);
  // The tree shows the order, so there is no column for it.
  await expect(page.getByRole('columnheader', { name: 'Index' })).toHaveCount(0);
  await openRow(page, 'ADM_ORG_USR', 'menu');
  await expect(page).toHaveURL(/\/system\/en\/menu\?open=PROGRAM\.ADM_ORG_USR$/);
  const entry = row(page, 'PROGRAM:ADM_ORG_USR');
  await expect(entry).toBeInViewport();
  await expect(entry.filter({ has: page.locator('[data-open]') })).toHaveCount(1);
  await expect(page.getByTestId('record-panel')).toContainText('Place in the menu');
  await openMenu(page, entry);
  await rowEntry(page, 'up').click();
  await expect.poll(async () => (await entries())[0]).toBe('PROGRAM:ADM_ORG_USR');
  await openMenu(page, entry);
  await rowEntry(page, 'program').click();
  await expect(page).toHaveURL(/\/system\/en\/programs\?open=ADM_ORG_USR$/);
  await expect(page.getByTestId('record-panel').filter({ visible: true })).toContainText('Users');
  await expect.poll(programs).toEqual(['ADM_ORG_USR', 'ADM_ORG_OFC', 'ADM_ORG_VUS', 'ADM_ORG_ROL']);

  await openRow(page, 'ADM_ORG_USR', 'menu');
  await openMenu(page, entry);
  await rowEntry(page, 'standard').click();
  await expect.poll(entries).toEqual(['PROGRAM:ADM_ORG_OFC', 'PROGRAM:ADM_ORG_USR', 'PROGRAM:ADM_ORG_VUS', 'PROGRAM:ADM_ORG_ROL']);
});

test('a cell of the programs has no handle that copies it into others', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await cell(page, 'MDM_CMP_PTN', 'name').click();
  await expect(cell(page, 'MDM_CMP_PTN', 'name')).toHaveClass(/gn-cell-focus/);
  await expect(page.locator('.gn-range-handle')).toHaveCount(0);
  // The customers keep theirs, so the handle is still known by that name.
  await page.goto('/system/en/customers');
  await page.locator('.gn-pane-center [data-row-id] [data-col-id="name"]').filter({ visible: true }).first().click();
  await expect(page.locator('.gn-range-handle').first()).toBeVisible();
});

test('a screen of administration cannot be turned off', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_USR');
  await expect(page.getByTestId('on-ADM_ORG_USR')).toBeDisabled();
});

test('a program that does not exist says so in the panel', async ({ page }) => {
  await open(page, '/system/en/programs?open=NOBODY');
  await expect(page.getByTestId('record-panel')).toContainText('This record does not exist');
});

const found = async (page: Page, code: string) => (await call(page, 'get', '/programs')).find((one: { code: string }) => one.code === code);
const find = async (page: Page, q: string) => { await page.getByTestId('search').fill(q); await page.getByTestId('search').press('Enter'); };
/** The window in which the buttons of a program are entered. */
const buttons = (page: Page) => page.getByTestId('program-buttons');
const button = (page: Page, i: number, what: string) => buttons(page).getByTestId(`field-controls[${i}].${what}`);
const done = (page: Page) => buttons(page).getByTestId('action-buttons-done').click();

test('AC-17, AC-19, AC-20 a program is added in the chosen group, changed, and deleted after a question', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs?q=MDM_CMP');
  await row(page, 'GROUP:MDM_CMP').getByRole('gridcell').nth(1).click();
  await page.getByTestId('action-new').click();
  await typeInto(page, '#1', 'name', 'Visits');
  await cell(page, '#1', 'code').click();
  await page.keyboard.type(code.toLowerCase());
  await page.keyboard.press('Enter');
  await saveTable(page);
  await openRow(page, code);
  await expect(panel(page)).toContainText('No company sees an added program until one of its packages has it and the standard menu shows it.');
  await expect(row(page, code)).toContainText('Visits');
  await expect(page.getByTestId(`on-${code}`)).toBeChecked();
  const menu = (await call(page, 'get', '/menu')).filter((one: { parentCode: string }) => one.parentCode === 'MDM_CMP');
  expect(menu.toSorted((a: { sortOrder: number }, b: { sortOrder: number }) => a.sortOrder - b.sortOrder).at(-1).code).toBe(code);

  // The table has all of it, so the panel is only read.
  await expect(panel(page).getByTestId('action-edit')).toHaveCount(0);
  await panel(page).getByTestId('action-close-panel').click();
  await typeInto(page, code, 'name', 'Tours');
  await saveTable(page);
  await openRow(page, code);
  await expect(panel(page)).toContainText('Tours');

  await panel(page).getByTestId('action-close-panel').click();
  await row(page, code).getByRole('gridcell').nth(1).click();
  await page.getByTestId('action-list-delete').click();
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(row(page, code)).toHaveCount(0);
  expect(await found(page, code)).toBeUndefined();
  // One of the product has no way to be deleted.
  await row(page, 'MDM_CMP_PTN').getByRole('gridcell').nth(1).click();
  await expect(page.getByTestId('action-list-delete')).toBeDisabled();
});

test('AC-18 a code that is wrong or in use is refused at the code', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP');
  const reason = page.locator('.gn-tooltip-error');
  const save = page.getByTestId('action-table-save');
  await page.getByTestId('action-new').click();
  await save.click();
  await expect(reason).toHaveText('Main name is required');
  await typeInto(page, '#1', 'name', 'Visits');
  for (const [code, text] of [
    ['MDM_CMP', 'Area, group and screen of three capital letters each'], ['ZZZ_CMP_ONE', 'The menu of the product has no such area and group.'], ['MDM_CMP_PTN', 'This code is already used.'],
  ] as const) {
    await typeInto(page, '#1', 'code', code);
    await save.click();
    await expect(reason).toContainText(text);
  }
  // Two new ones with one code: only the backend compares them, and it names the row.
  const code = programCode();
  await typeInto(page, '#1', 'code', code);
  await page.getByTestId('action-new').click();
  await typeInto(page, '#2', 'name', 'Twice');
  await typeInto(page, '#2', 'code', code);
  await save.click();
  await confirmSave(page);
  await expect(cell(page, '#1', 'code')).toHaveClass(/gn-cell-invalid/);
  expect(await found(page, code)).toBeUndefined();
});

test('AC-34 programs are typed right below the chosen line, or at the end, and saved together', async ({ page }) => {
  const [first, second, third] = [programCode(), programCode('MDM_LOC'), programCode('MDM_FIN')];
  const keys = () => page.locator('.gn-pane-center [data-row-id]').evaluateAll((rows) => rows.map((one) => one.getAttribute('data-row-id')));
  const below = async (key: string) => { const all = await keys(); return all[all.indexOf(key) + 1]; };
  await open(page, '/system/en/programs');
  await page.getByTestId('fold-MDM').click();
  await page.getByTestId('fold-MDM_CMP').click();
  // Beside a program, with the beginning of its code.
  await cell(page, 'MDM_CMP_PTN', 'name').click();
  await page.getByTestId('action-new').click();
  await expectChosen(page, '#1', 'name');
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
  expect(await below('MDM_CMP_PTN')).toBe('#1');
  await expect(cell(page, '#1', 'code')).toHaveText('MDM_CMP_');
  await typeInto(page, '#1', 'name', 'Visits');
  await typeInto(page, '#1', 'code', first);
  // Below a closed group, and below an area with only its part of the code.
  await cell(page, 'GROUP:MDM_LOC', 'code').click();
  await page.getByTestId('action-new').click();
  expect(await below('GROUP:MDM_LOC')).toBe('#2');
  await expect(cell(page, '#2', 'code')).toHaveText('MDM_LOC_');
  await typeInto(page, '#2', 'name', 'Ports of call');
  await typeInto(page, '#2', 'code', second);
  await cell(page, 'AREA:MDM', 'code').click();
  await page.getByTestId('action-new').click();
  expect(await below('AREA:MDM')).toBe('#3');
  await expect(cell(page, '#3', 'code')).toHaveText('MDM_');
  await page.getByTestId('action-list-delete').click();
  await expect(row(page, '#3')).toHaveCount(0);
  // It stays in sight below its line when the area is closed.
  await page.getByTestId('fold-MDM').click();
  await expect(row(page, '#1')).toBeVisible();
  let calls = 0;
  page.on('request', (request) => { if (request.method() === 'POST' && request.url().includes('/system/programs')) calls++; });
  await saveTable(page);
  expect(calls).toBe(1);
  // Their levels are open, and the one that was typed first is in sight.
  await expect(row(page, first)).toBeInViewport();
  await find(page, second);
  await expect(row(page, second)).toContainText('Ports of call');
  await find(page, '');

  // Nothing is chosen after a reload: at the end, below nothing, and saved it goes where its code says.
  await page.reload();
  await expect(row(page, 'AREA:MDM')).toBeVisible();
  await page.getByTestId('action-new').click();
  await expect.poll(async () => (await keys()).at(-1)).toBe('#1');
  await expect(cell(page, '#1', 'code')).toHaveText('');
  await typeInto(page, '#1', 'name', 'Payments');
  await typeInto(page, '#1', 'code', third);
  await saveTable(page);
  await expect(row(page, third)).toBeInViewport();
  expect((await call(page, 'get', '/menu')).find((one: { code: string }) => one.code === third).parentCode).toBe('MDM_FIN');
  for (const code of [first, second, third]) await call(page, 'delete', `/programs/${code}`);
});

test('AC-20 a program that a package has is not deleted', async ({ page }) => {
  const code = programCode();
  await open(page, `/system/en/programs?q=${code}`);
  await call(page, 'post', '/programs', { code, name: 'Sold' });
  const pack = await call(page, 'post', '/packages', { code: `P${code}`, name: 'With it', maxUsers: 1, programs: [code] });
  await page.reload();
  await row(page, code).getByRole('gridcell').nth(1).click();
  await page.getByTestId('action-list-delete').click();
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.getByText('A package has this program.').first()).toBeVisible();
  await expect(row(page, code)).toBeVisible();
  await call(page, 'put', `/packages/${pack.id}`, { name: pack.name, maxUsers: 1, programs: ['MDM_CMP_PTN'], version: pack.version });
  await call(page, 'delete', `/programs/${code}`);
});

test('AC-24, AC-35 the buttons of an added program are entered in a window, checked, and saved with the table', async ({ page }) => {
  const code = programCode();
  const thing = `${code.slice(-3).toLowerCase()}x`;
  await open(page, '/system/en/programs?q=MDM_CMP');
  await cell(page, 'GROUP:MDM_CMP', 'code').click();
  await page.getByTestId('action-new').click();
  await typeInto(page, '#1', 'name', 'Visits');
  await typeInto(page, '#1', 'code', code);
  await cell(page, '#1', 'controls').dblclick();
  await expect(buttons(page)).toContainText('Buttons of Visits');
  // Given up, nothing is changed.
  const add = buttons(page).getByTestId('action-add-control');
  await add.click();
  await expect(button(page, 0, 'code')).toHaveValue(`${code.slice(-3).toLowerCase()}:read`);
  await expect(button(page, 0, 'name')).toHaveValue('Open');
  await buttons(page).getByTestId('action-cancel').click();
  await expect(buttons(page)).toHaveCount(0);
  await expect(cell(page, '#1', 'controls')).toHaveText('No buttons');
  // The keyboard is back on the cell, and Enter opens it again.
  await page.keyboard.press('Enter');
  await add.click();
  await button(page, 0, 'code').fill(`${thing}:read`);
  await add.click();
  await expect(button(page, 1, 'code')).toHaveValue(`${thing}:`);
  await button(page, 1, 'name').fill('Plan');
  await done(page);
  await expect(buttons(page).getByText('Two words in small letters')).toBeVisible();
  await button(page, 1, 'code').fill('partner:write');
  await done(page);
  await expect(buttons(page).getByText('This code is already used.')).toBeVisible();
  await button(page, 1, 'code').fill(`${thing}:write`);
  await button(page, 1, 'names').fill('Lên lịch');
  await button(page, 0, 'code').fill(`${thing}:look`);
  await done(page);
  await expect(buttons(page).getByText('One button must be “read”')).toBeVisible();
  // Only the backend knows a right that no program shows. It is said at the cell.
  await button(page, 0, 'code').fill('user:read');
  await button(page, 1, 'code').fill('user:invent');
  await done(page);
  await expect(buttons(page).getByText('This code is already used.')).toBeVisible();
  await button(page, 0, 'code').fill(`${thing}:read`);
  await button(page, 1, 'code').fill(`${thing}:write`);
  await done(page);
  await expect(buttons(page)).toHaveCount(0);
  await expect(cell(page, '#1', 'controls')).toHaveText('Open, Plan');
  expect(await found(page, code)).toBeUndefined();
  await saveTable(page);
  await expect(cell(page, code, 'controls')).toHaveText('Open, Plan');
  expect((await found(page, code)).controls[1]).toEqual({ code: `${thing}:write`, name: 'Plan', names: { vi: 'Lên lịch' } });

  // One is taken away, the other one stays as it is.
  await cell(page, code, 'controls').dblclick();
  await expect(button(page, 1, 'names')).toHaveValue('Lên lịch');
  await buttons(page).getByTestId('action-remove-control-1').click();
  await done(page);
  await saveTable(page);
  expect((await found(page, code)).controls).toEqual([{ code: `${thing}:read`, name: 'Open', names: {} }]);
  await call(page, 'delete', `/programs/${code}`);

  // Those of the product are locked, and say why.
  await expect(cell(page, 'MDM_CMP_PTN', 'controls').getByRole('img')).toHaveAccessibleName(/^These buttons come with the product/);
  await cell(page, 'MDM_CMP_PTN', 'controls').dblclick();
  await expect(buttons(page)).toHaveCount(0);
});

test('AC-35 a button that the backend refuses is marked at its cell', async ({ page }) => {
  const [first, second] = [programCode(), programCode()];
  await open(page, '/system/en/programs?q=MDM_CMP');
  for (const [i, code] of [first, second].entries()) {
    await page.getByTestId('action-new').click();
    await typeInto(page, `#${i + 1}`, 'name', code);
    await typeInto(page, `#${i + 1}`, 'code', code);
    await cell(page, `#${i + 1}`, 'controls').dblclick();
    await buttons(page).getByTestId('action-add-control').click();
    await button(page, 0, 'code').fill(`${first.slice(-3).toLowerCase()}y:read`);
    await done(page);
  }
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(page.locator('[data-col-id="controls"].gn-cell-invalid')).toHaveCount(1);
  expect(await found(page, first)).toBeUndefined();
});

test('AC-26 a reserved program is listed turned off, and is added with its code and name', async ({ page }) => {
  await open(page, '/system/en/programs');
  const reserved = (await call(page, 'get', '/programs')).find((one: { reserved?: boolean }) => one.reserved);
  await find(page, reserved.code);
  const line = row(page, reserved.code);
  await expect(line.getByRole('switch')).not.toBeChecked();
  await openRow(page, reserved.code);
  await expect(panel(page)).toContainText('The product keeps this code');
  await expect(panel(page).getByTestId('action-edit')).toHaveCount(0);
  await panel(page).getByTestId('action-close-panel').click();
  await cell(page, reserved.code, 'code').click();
  await expect(page.getByTestId('action-list-delete')).toBeDisabled();
  await page.getByTestId('action-new').click();
  await expect(cell(page, '#1', 'code')).toHaveText(reserved.code);
  await expect(cell(page, '#1', 'name')).toHaveText(reserved.name);
  await saveTable(page);
  await expect(page.getByTestId(`on-${reserved.code}`)).toBeChecked();
  await line.getByRole('gridcell').nth(1).click();
  await page.getByTestId('action-list-delete').click();
  await page.getByTestId('action-table-save').click();
  await confirmSave(page);
  await expect(line.getByRole('switch')).not.toBeChecked();
  // Nobody can put one in a package.
  // Its cell can be edited once the programs and the menu have come.
  const programs = Promise.all([page.waitForResponse(/\/api\/system\/programs$/), page.waitForResponse(/\/api\/system\/menu$/)]);
  await page.goto('/system/en/packages?q=BASIC');
  for (const answer of await programs) await answer.finished();
  await cell(page, 'BASIC', 'programs').dblclick();
  await expect(page.getByRole('option', { name: 'Trade partners', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: reserved.name, exact: true })).toHaveCount(0);
});

test('AC-31 the code of an added program is changed in its cell, also while a package has it', async ({ page }) => {
  const [code, other, third] = [programCode(), programCode(), programCode()];
  await open(page, '/system/en/programs?q=MDM_CMP');
  await call(page, 'post', '/programs', { code, name: 'Visits', controls: [{ code: `${code.slice(-3).toLowerCase()}x:read`, name: 'Open' }] });
  await page.reload();
  await cell(page, code, 'code').click();
  await page.keyboard.type('MDM_CMP_PTN');
  await page.keyboard.press('Enter');
  await page.getByTestId('action-table-save').click();
  await expect(page.locator('.gn-tooltip-error')).toHaveText('This code is already used.');
  await typeInto(page, code, 'code', other);
  await saveTable(page);
  await expect(row(page, code)).toHaveCount(0);
  await expect(row(page, other)).toContainText('Visits');
  expect(await found(page, code)).toBeUndefined();
  expect((await found(page, other)).controls).toHaveLength(1);

  const pack = await call(page, 'post', '/packages', { code: `P${code}`, name: 'With it', maxUsers: 1, programs: [other] });
  await page.reload();
  await expect(row(page, other)).toBeVisible();
  await typeInto(page, other, 'code', third);
  await saveTable(page);
  expect((await call(page, 'get', `/packages/${pack.id}`)).programs).toEqual([third]);
  const { version } = await call(page, 'get', `/packages/${pack.id}`);
  await call(page, 'put', `/packages/${pack.id}`, { name: pack.name, maxUsers: 1, programs: ['MDM_CMP_PTN'], version });
  await call(page, 'delete', `/programs/${third}`);
});

test('AC-32, AC-36 the code of a program of the product is changed in its cell', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs?q=MDM_LOC');
  await typeInto(page, 'MDM_LOC_LCN', 'code', 'MDM_CMP_PTN');
  await page.getByTestId('action-table-save').click();
  await expect(page.locator('.gn-tooltip-error')).toHaveText('This code is already used.');
  await typeInto(page, 'MDM_LOC_LCN', 'code', code);
  await saveTable(page);
  await expect(cell(page, 'MDM_LOC_LCN', 'code')).toHaveText(code);
  expect(await found(page, 'MDM_LOC_LCN')).toMatchObject({ alias: code, own: false });
  // The frontend has no page for that code, so the link is marked.
  await expect(cell(page, 'MDM_LOC_LCN', 'url').getByRole('link')).toHaveAttribute('title', /^This version has no page for this code/);
  // It is found and shown by that code, also in the standard menu.
  await find(page, code);
  await expect(row(page, 'MDM_LOC_LCN')).toHaveCount(1);
  await openRow(page, 'MDM_LOC_LCN');
  await expect(panel(page)).toContainText(code);
  await page.goto('/system/en/menu?open=PROGRAM.MDM_LOC_LCN');
  await expect(cell(page, 'PROGRAM:MDM_LOC_LCN', 'code')).toHaveText(code);
  await page.goto('/system/en/programs?q=MDM_LOC');
  await typeInto(page, 'MDM_LOC_LCN', 'code', 'MDM_LOC_LCN');
  await saveTable(page);
  expect((await found(page, 'MDM_LOC_LCN')).alias).toBeNull();
  await expect(cell(page, 'MDM_LOC_LCN', 'url').getByRole('link')).toHaveAttribute('title', /^Open the page/);
});

test('AC-38 a reserved program is set up in its own row, and reserved again when it is deleted', async ({ page }) => {
  await open(page, '/system/en/programs');
  // Not the first one, which another test adds.
  const { code, name } = (await call(page, 'get', '/programs')).filter((one: { reserved?: boolean }) => one.reserved)[1];
  await find(page, code);
  await typeInto(page, code, 'url', code.toLowerCase().replaceAll('_', '-'));
  const alias = programCode();
  await typeInto(page, code, 'code', alias);
  await page.getByTestId(`on-${code}`).click();
  await saveTable(page);
  expect(await found(page, code)).toMatchObject({ name, own: true, reserved: false, active: true, alias, url: code.toLowerCase().replaceAll('_', '-') });
  await call(page, 'delete', `/programs/${code}`);
  expect(await found(page, code)).toMatchObject({ name, own: false, reserved: true, active: false, alias: null, url: null });
  // Turned on only when somebody does that.
  await page.reload();
  await typeInto(page, code, 'name', 'Set up later');
  await saveTable(page);
  expect(await found(page, code)).toMatchObject({ name: 'Set up later', own: true, active: false });
  await call(page, 'delete', `/programs/${code}`);
});

test('AC-37 the url of a program is typed in its cell', async ({ page }) => {
  const code = programCode(), url = code.toLowerCase().replaceAll('_', '-');
  await open(page, '/system/en/programs?q=MDM_CMP');
  // One click opens the page on the tenants' site, in a new tab. A double click beside the link edits the cell.
  const link = (key: string) => cell(page, key, 'url').getByRole('link');
  await expect(link('MDM_CMP_PTN')).toHaveText('partners');
  await expect(link('MDM_CMP_PTN')).toHaveAttribute('href', '/u/0/en/partners');
  const [opened] = await Promise.all([page.waitForEvent('popup'), link('MDM_CMP_PTN').click()]);
  await opened.waitForURL(/partners/);
  await opened.close();
  await page.getByTestId('action-new').click();
  await typeInto(page, '#1', 'name', 'Visits');
  await typeInto(page, '#1', 'code', code);
  await typeInto(page, '#1', 'url', url);
  await saveTable(page);
  expect((await found(page, code)).url).toBe(url);
  await expect(link(code)).toHaveAttribute('href', `/u/0/en/${url}`);
  for (const [wrong, why] of [['partners', 'Another program has this URL.'], ['Visits/5', 'Small letters, digits']] as const) {
    await typeInto(page, code, 'url', wrong);
    await page.getByTestId('action-table-save').click();
    await expect(page.locator('.gn-tooltip-error')).toContainText(why);
  }
  await cell(page, code, 'url').click();
  await page.keyboard.press('Delete');
  await saveTable(page);
  expect((await found(page, code)).url).toBeNull();
  // Without a url the address has the code.
  await expect(link(code)).toHaveAttribute('href', `/u/0/en/${code}`);
  await call(page, 'delete', `/programs/${code}`);
});

test('AC-37 two programs change their urls in one save', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP');
  const [one, two] = [programCode(), programCode()], urlOf = (code: string) => code.toLowerCase().replaceAll('_', '-');
  for (const code of [one, two]) await call(page, 'post', '/programs', { code, name: 'Visits', url: urlOf(code) });
  await page.reload();
  await typeInto(page, one, 'url', urlOf(two));
  await typeInto(page, two, 'url', urlOf(one));
  await saveTable(page);
  expect([(await found(page, one)).url, (await found(page, two)).url]).toEqual([urlOf(two), urlOf(one)]);
  for (const code of [one, two]) await call(page, 'delete', `/programs/${code}`);
});

test('AC-38 a reserved program that waits in its row is not offered again by "New"', async ({ page }) => {
  await open(page, '/system/en/programs');
  const { code } = (await call(page, 'get', '/programs')).filter((one: { reserved?: boolean }) => one.reserved)[2];
  await find(page, code);
  await typeInto(page, code, 'name', 'Set up');
  await cell(page, code, 'name').click();
  await page.getByTestId('action-new').click();
  await expect(cell(page, '#1', 'code')).toHaveText(`${code.slice(0, 7)}_`);
  await expect(cell(page, code, 'name')).toHaveText('Set up');
});

test('an area or a group leads to the standard menu, which names it', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await cell(page, 'GROUP:MDM_CMP', 'name').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Open in the standard menu' }).click();
  await expect(page).toHaveURL(/\/system\/en\/menu\?open=GROUP\.MDM_CMP$/);
});

test('AC-27, AC-29 an added program is out of the menu until it is shown there, and may have another name there', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs?q=MDM_CMP');
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.reload();
  await openRow(page, code);
  await expect(panel(page)).toContainText('The standard menu does not show this program.');
  await panel(page).getByTestId('link-menu').click();
  await expect(page).toHaveURL(new RegExp(`/menu\\?open=PROGRAM\\.${code}$`));
  const entry = `PROGRAM:${code}`;
  await expect(row(page, entry)).toContainText('Visits');
  await panel(page).filter({ visible: true }).getByTestId('action-close-panel').click();
  const shown = page.getByTestId(`shown-${code}`);
  await expect(shown).not.toBeChecked();
  await shown.click();
  await saveTable(page);
  await expect(shown).toBeChecked();

  // The menu follows the main name until it has one of its own.
  const { version } = await found(page, code);
  await call(page, 'put', `/programs/${code}`, { version, name: 'Tours' });
  await page.goto(`/system/en/menu?open=PROGRAM.${code}`);
  await panel(page).filter({ visible: true }).getByTestId('action-close-panel').click();
  await expect(cell(page, entry, 'name')).toHaveText('Tours');
  await typeInto(page, entry, 'name', 'Our tours');
  await saveTable(page);
  await page.goto(`/system/en/programs?q=MDM_CMP&open=${code}`);
  await expect(panel(page)).toContainText('Tours');
  await expect(panel(page)).not.toContainText('The standard menu does not show');
  await expect(row(page, code)).toContainText('Tours');
  await expect(row(page, code)).not.toContainText('Our tours');
  await call(page, 'delete', `/programs/${code}`);
});
