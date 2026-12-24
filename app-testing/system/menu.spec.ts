import { expect, type Page, test } from '@playwright/test';
import { editor, open, openMenu, row, rowClosed, rowEntry, saveRow, uniqueCode } from './session';

// One menu for all of them, so they take turns.
test.describe.configure({ mode: 'default' });
test.beforeEach(({ page }) => open(page, '/system/en/menu'));

async function act(page: Page, code: string, action: string) {
  await openMenu(page, page.locator(`[data-row-id$=":${code}"]`));
  await rowEntry(page, action).click();
}
/** With the button above the tree, which acts on the chosen row. */
async function remove(page: Page, code: string) {
  await page.locator(`[data-row-id$=":${code}"]`).getByRole('gridcell').first().click();
  await page.getByTestId('action-list-delete').click();
  await page.getByTestId('action-confirm').click();
}
const codes = (page: Page) => page.locator('[data-row-id]').evaluateAll((rows) => [...new Set(rows.map((one) => one.getAttribute('data-row-id')))]);

test('AC-5 an area and a group are added, moved and deleted', async ({ page }) => {
  const area = uniqueCode('S_').toUpperCase();
  const group = uniqueCode('S_').toUpperCase();
  // AC-14: a new entry is typed in a row of the grid. Nothing is chosen, so it is an area at the end.
  await page.getByTestId('action-new').click();
  expect((await codes(page)).at(-1)).toBe('NEW');
  const name = editor(page, 'Name');
  await expect(name).toBeFocused();
  await editor(page, 'Code').fill('TOOLS');
  await saveRow(page);
  await expect(page.getByText('Name is required')).toBeVisible();
  await name.pressSequentially('Tools 1');
  await saveRow(page);
  await expect(page.getByText('Contains a character that is not allowed, or starts or ends wrongly.')).toBeVisible();
  await editor(page, 'Code').fill(area);
  await editor(page, 'Icon').click();
  await page.getByRole('option', { name: 'Star', exact: true }).click();
  await name.press('End');
  await name.press('ArrowLeft');
  await name.press('Backspace');
  await expect(name).toHaveValue('Tools1');
  await name.press('Enter');
  await rowClosed(page);
  await expect(row(page, `AREA:${area}`)).toContainText('Tools1');
  await expect(row(page, `AREA:${area}`)).toContainText('Star');
  expect((await codes(page)).at(-1)).toBe(`AREA:${area}`);

  await act(page, area, 'up');
  await expect.poll(async () => (await codes(page)).at(-1)).toBe('AREA:ADM');

  // The chosen area gets the new group. The names in other languages are written afterwards.
  await row(page, `AREA:${area}`).getByRole('gridcell', { name: area }).click();
  await expect(page.getByTestId('action-new')).toHaveAttribute('title', 'New group in Tools1');
  await page.getByTestId('action-new').click();
  await expect(name).toBeFocused();
  await name.press('Escape');
  await rowClosed(page);
  await page.getByTestId('action-new').click();
  await expect(editor(page, 'Area or group')).toHaveAttribute('placeholder', 'Tools1');
  await editor(page, 'Code').fill(group);
  await name.fill('Lists');
  await saveRow(page);
  // The level that holds it opens by itself.
  await expect(row(page, `GROUP:${group}`)).toContainText('Lists');

  await remove(page, area);
  await expect(page.getByText('This still holds something.')).toBeVisible();
  for (const [kind, code] of [['GROUP', group], ['AREA', area]]) {
    await remove(page, code);
    await expect(row(page, `${kind}:${code}`)).toHaveCount(0);
  }
  await expect(page.getByText('This still holds something.')).toHaveCount(0);
});

test('an entry of the product is renamed and hidden, and goes back to standard', async ({ page }) => {
  await page.getByTestId('fold-MDM').click();
  const companies = row(page, 'GROUP:MDM_CMP');
  await companies.getByRole('gridcell').first().dblclick();
  await editor(page, 'Name').fill('Business partners');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(companies).toContainText('Business partners');
  await page.getByTestId('shown-MDM_CMP').click();
  await expect(page.getByTestId('shown-MDM_CMP')).not.toBeChecked();
  await page.reload();
  await page.getByTestId('fold-MDM').click();
  await expect(companies).toContainText('Business partners');
  await act(page, 'MDM_CMP', 'standard');
  await expect(companies).toContainText('Companies');
  await expect(page.getByTestId('shown-MDM_CMP')).toBeChecked();
});

test('AC-16 an entry opens beside the tree to read', async ({ page }) => {
  const area = uniqueCode('S_').toUpperCase();
  await page.getByTestId('action-new').click();
  await editor(page, 'Code').fill(area);
  await editor(page, 'Name').fill('Panel');
  await saveRow(page);
  await rowClosed(page);
  await act(page, area, 'view');
  await expect(page).toHaveURL(new RegExp(`/menu\\?open=AREA\\.${area}$`));
  await expect(page.getByTestId('record-panel')).toContainText('Main name');
  await page.getByTestId('action-edit').click();
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
  await editor(page, 'Names in other languages').fill('{"vi": "Khung"}');
  await page.keyboard.press('Enter');
  await rowClosed(page);
  await expect(row(page, `AREA:${area}`)).toContainText('vi: Khung');
  await act(page, area, 'view');
  await expect(page.getByTestId('record-panel')).toContainText('vi: Khung');
  // The state of an entry is for developers only.
  await expect(page.getByRole('columnheader', { name: 'State' })).toHaveCount(0);
  // It lies over the buttons of the list.
  await page.getByTestId('action-close-panel').click();
  await remove(page, area);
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
  await page.getByTestId('action-edit').click();
  const group = editor(page, 'Area or group');
  await group.click();
  const node = (name: string) => page.getByRole('treeitem', { name, exact: true });
  // The area that holds it is open already, the others are not. An area itself cannot be chosen.
  await expect(node('Money')).toHaveAttribute('aria-selected', 'true');
  await expect(node('Logs')).toHaveCount(0);
  await node('Administration').click();
  await node('Organisation').click();
  await expect(group).toHaveAttribute('placeholder', 'Organisation');
  await group.click();
  await group.fill('places');
  await expect(page.getByRole('treeitem')).toHaveCount(2);
  await node('Places').click();
  await saveRow(page);
  await rowClosed(page);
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
