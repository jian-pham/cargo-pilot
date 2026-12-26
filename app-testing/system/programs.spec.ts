import { expect, type Page, test } from '@playwright/test';
import { call, cell, confirmSave, expectChosen, open, openMenu, openRow, panel, programCode, row, rowEntry, saveTable, typeInto } from './session';

// They change the same programs, so they take turns.
test.describe.configure({ mode: 'default' });

test('a program is found below its area and group, read, and renamed in its cell', async ({ page }) => {
  await open(page, '/system/en/programs');
  // A tree that is closed at first. An area is only a heading, so it has no menu, no editors and no switch.
  await expect(row(page, 'AREA:MDM').first()).toBeVisible();
  await expect(row(page, 'MDM_CMP_PTN')).toHaveCount(0);
  await row(page, 'AREA:MDM').getByRole('gridcell').first().click({ button: 'right' });
  await expect(page.getByRole('menu')).toHaveCount(0);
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
const field = (page: Page, name: string) => panel(page).getByTestId(`field-${name}`);
const submit = (page: Page) => panel(page).getByTestId('action-submit').click();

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

  // Its name is a cell like the others. Its form has the buttons too.
  await panel(page).getByTestId('action-close-panel').click();
  await typeInto(page, code, 'name', 'Tours');
  await saveTable(page);
  await openRow(page, code);
  await panel(page).getByTestId('action-edit').click();
  await expect(field(page, 'code')).toBeDisabled();
  await expect(field(page, 'name')).toHaveValue('Tours');
  await field(page, 'name').fill('Calls');
  await submit(page);
  await confirmSave(page);
  await expect(panel(page).getByRole('status')).toHaveText('Saved.');
  await expect(row(page, code)).toContainText('Calls');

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

test('AC-24 the buttons of an added program are checked, and one of the product keeps its own', async ({ page }) => {
  const code = programCode();
  const thing = code.slice(-3).toLowerCase();
  await open(page, `/system/en/programs?q=${code}`);
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.goto(`/system/en/programs?q=${code}&open=${code}`);
  await panel(page).getByTestId('action-edit').click();
  const button = (i: number, what: string) => field(page, `controls[${i}].${what}`);
  const add = panel(page).getByTestId('action-add-control');
  await add.click();
  await expect(button(0, 'code')).toHaveValue(`${thing}:read`);
  await expect(button(0, 'name')).toHaveValue('Open');
  await add.click();
  await expect(button(1, 'code')).toHaveValue(`${thing}:`);
  await button(1, 'name').fill('Plan');
  await submit(page);
  await expect(panel(page).getByText('Two words in small letters')).toBeVisible();
  await button(1, 'code').fill('partner:write');
  await submit(page);
  await expect(panel(page).getByText('This code is already used.')).toBeVisible();
  await button(1, 'code').fill(`${thing}:write`);
  await button(1, 'names').fill('Lên lịch');
  await button(0, 'code').fill(`${thing}:look`);
  await submit(page);
  await expect(panel(page).getByText('One button must be “read”')).toBeVisible();
  // Only the backend knows a right that no program shows.
  await button(0, 'code').fill('user:read');
  await button(1, 'code').fill('user:invent');
  await submit(page);
  await expect(panel(page).getByText('This code is already used.')).toBeVisible();
  await button(0, 'code').fill(`${thing}:read`);
  await button(1, 'code').fill(`${thing}:write`);
  await submit(page);
  await confirmSave(page);
  await expect(panel(page)).toContainText(`Plan ${thing}:write`);
  await expect(row(page, code)).toContainText('Open, Plan');
  // One is taken away, the other one stays as it is.
  await panel(page).getByTestId('action-edit').click();
  await expect(button(1, 'names')).toHaveValue('Lên lịch');
  await panel(page).getByTestId('action-remove-control-1').click();
  await submit(page);
  await confirmSave(page);
  await expect(panel(page).getByRole('status')).toHaveText('Saved.');
  expect((await found(page, code)).controls).toEqual([{ code: `${thing}:read`, name: 'Open', names: {} }]);
  await call(page, 'delete', `/programs/${code}`);

  await page.goto('/system/en/programs?open=MDM_CMP_PTN');
  await expect(panel(page)).toContainText('partner:write');
  await expect(panel(page).getByTestId('action-edit')).toHaveCount(0);
});

test('AC-26 a reserved program is listed without a page and a state, and is added with its code and name', async ({ page }) => {
  await open(page, '/system/en/programs');
  const reserved = (await call(page, 'get', '/programs')).find((one: { reserved?: boolean }) => one.reserved);
  await find(page, reserved.code);
  const line = row(page, reserved.code);
  await expect(line).toContainText('No page yet');
  await expect(line.getByRole('switch')).toHaveCount(0);
  await openRow(page, reserved.code);
  await expect(panel(page)).toContainText('The product keeps this code');
  await expect(panel(page).getByTestId('action-edit')).toHaveCount(0);
  await panel(page).getByTestId('action-close-panel').click();
  await cell(page, reserved.code, 'name').click();
  await page.keyboard.press('F2');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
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
  await expect(line.getByRole('switch')).toHaveCount(0);
  // Nobody can put one in a package.
  // Its cell can be edited once the programs and the menu have come.
  const programs = Promise.all([page.waitForResponse(/\/api\/system\/programs$/), page.waitForResponse(/\/api\/system\/menu$/)]);
  await page.goto('/system/en/packages?q=BASIC');
  for (const answer of await programs) await answer.finished();
  await cell(page, 'BASIC', 'programs').dblclick();
  await expect(page.getByRole('option', { name: 'Trade partners', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: reserved.name, exact: true })).toHaveCount(0);
});

test('AC-31 the code of an added program is changed in its cell until a package has the program', async ({ page }) => {
  const [code, other] = [programCode(), programCode()];
  await open(page, '/system/en/programs?q=MDM_CMP');
  await call(page, 'post', '/programs', { code, name: 'Visits', controls: [{ code: `${code.slice(-3).toLowerCase()}x:read`, name: 'Open' }] });
  await page.reload();
  // One of the product keeps its code, and says so.
  const lock = (key: string) => cell(page, key, 'code').getByRole('img');
  await expect(lock('MDM_CMP_PTN')).toHaveAccessibleName('This code comes with the product and cannot be changed.');
  await expect(lock(code)).toHaveCount(0);
  await cell(page, 'MDM_CMP_PTN', 'code').click();
  await page.keyboard.press('F2');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await cell(page, code, 'code').click();
  await page.keyboard.type('mdm_cmp_ptn');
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
  await expect(lock(other)).toHaveAccessibleName('1 package has this program. Take it out of every package to change the code.');
  await cell(page, other, 'code').click();
  await page.keyboard.press('F2');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await call(page, 'put', `/packages/${pack.id}`, { name: pack.name, maxUsers: 1, programs: ['MDM_CMP_PTN'], version: pack.version });
  await call(page, 'delete', `/programs/${other}`);
});

test('AC-32 the page of a program is read, and an added one has none yet', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs?q=MDM_CMP');
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.reload();
  await expect(cell(page, 'MDM_CMP_PTN', 'page')).toHaveText('modules/master/partner');
  await expect(cell(page, code, 'page')).toHaveText('No page yet');
  await cell(page, code, 'page').click();
  await page.keyboard.press('F2');
  await expect(page.locator('.gn-editor')).toHaveCount(0);
  await call(page, 'delete', `/programs/${code}`);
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

test('closing a record asks first when its form is not saved', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs');
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.goto(`/system/en/programs?open=${code}`);
  await panel(page).getByTestId('action-edit').click();
  await field(page, 'name').fill('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-cancel').click();
  await expect(field(page, 'name')).toHaveValue('Half typed');
  await page.getByTestId('action-close-panel').click();
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL('/system/en/programs');
  await call(page, 'delete', `/programs/${code}`);
});
