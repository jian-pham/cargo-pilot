import { expect, type Page, test } from '@playwright/test';
import { call, cell, choose, confirmSave, open, panel, programCode, typeInto } from './session';

// They change the buttons of the same programs, so they take turns.
test.describe.configure({ mode: 'default' });

const field = (page: Page, name: string) => panel(page).getByTestId(`field-${name}`);
const place = (page: Page, name: string) => panel(page).getByTestId(`place-${name}`);
const buttonsOf = (page: Page, code: string) => call(page, 'get', `/programs/${code}/buttons`);
/** The names of the buttons of a place, from above. */
const names = (page: Page, name: string) => place(page, name).locator('[data-testid^="open-button-"] .font-medium');

async function save(page: Page) {
  await panel(page).getByTestId('action-save-buttons').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
}
/** Back to what the release brings. */
async function reset(page: Page, code: string) {
  const { version, buttons } = await buttonsOf(page, code);
  await call(page, 'put', `/programs/${code}/buttons`, { version, controls: null, groups: [], buttons: buttons.flatMap(({ standard }: { standard: object | null }) => (standard ? [standard] : [])) });
}
async function openButtons(page: Page, code: string) {
  await cell(page, code, 'buttons').dblclick();
  await expect(panel(page).getByTestId('view-buttons')).toHaveAttribute('aria-selected', 'true');
  await expect(panel(page).getByTestId('rights-of-screen')).toBeVisible();
}

test('buttons AC-1, AC-2, AC-3 a button is added, set, moved into a group, and deleted', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_OFC');
  await reset(page, 'ADM_ORG_OFC');
  await openButtons(page, 'ADM_ORG_OFC');
  // The rights of the product are only read.
  await expect(panel(page).getByTestId('rights-of-screen')).toContainText('office:write');
  await expect(panel(page).getByTestId('action-add-control')).toHaveCount(0);
  await expect(panel(page).getByTestId('action-save-buttons')).toBeDisabled();

  await panel(page).getByTestId('action-add-button').click();
  await panel(page).getByTestId('action-save-buttons').click();
  await expect(panel(page).getByText('Nothing was saved. Correct what is marked')).toBeVisible();
  await expect(panel(page).getByText('Required')).toHaveCount(3);
  // A name that is not declared cannot be typed: the function is chosen.
  await field(page, 'buttons[0].id').fill('read');
  await field(page, 'buttons[0].name').fill('Places');
  await field(page, 'buttons[0].names').fill('Địa điểm');
  await field(page, 'buttons[0].target').fill('MDM_LOC_LCN');
  await page.getByRole('option', { name: /MDM_LOC_LCN/ }).click();
  await panel(page).getByTestId('action-save-buttons').click();
  await confirmSave(page);
  // The backend knows better: that is the right that opens the screen.
  await expect(field(page, 'buttons[0].id')).toHaveAccessibleDescription(/already/i);
  await field(page, 'buttons[0].id').fill('places');
  await choose(page, field(page, 'buttons[0].icon'), 'List');
  await expect(panel(page).getByText('Above the list there is no record')).toBeVisible();
  await panel(page).getByTestId('action-all-buttons').click();
  await expect(names(page, 'LIST')).toHaveText(['Places']);

  await panel(page).getByTestId('action-add-button').click();
  await field(page, 'buttons[1].id').fill('users');
  await field(page, 'buttons[1].name').fill('People');
  await field(page, 'buttons[1].target').fill('ADM_ORG_USR');
  await page.getByRole('option', { name: /ADM_ORG_USR/ }).click();
  await choose(page, panel(page).getByTestId('field-group'), 'New group…');
  await field(page, 'groups[0].name').fill('Go to');
  await field(page, 'groups[0].menu').click();
  await panel(page).getByTestId('action-all-buttons').click();
  // The arrows move it, and so does the mouse, into the group too.
  await panel(page).getByTestId('action-up-group').click();
  await expect(names(page, 'LIST')).toHaveText(['People', 'Places']);
  await panel(page).getByTestId('button-places').dragTo(panel(page).getByTestId('button-users'));
  await expect(panel(page).getByTestId('group-group').locator('[data-testid^="open-button-"]')).toHaveCount(2);
  await save(page);
  await expect(cell(page, 'ADM_ORG_OFC', 'buttons')).toHaveText(/, Places, People$/);
  const { groups, buttons } = await buttonsOf(page, 'ADM_ORG_OFC');
  expect(groups).toEqual([{ id: 'group', name: 'Go to', names: {}, menu: true }]);
  expect(buttons.map(({ code, values }: { code: string; values: { group: string } }) => [code, values.group])).toEqual([['office:places', 'group'], ['office:users', 'group']]);
  expect(buttons[0].values).toMatchObject({ function: 'open-program', target: 'MDM_LOC_LCN', names: { vi: 'Địa điểm' }, icon: 'list', place: 'LIST' });
  // AC-5: a role can be given it now.
  await call(page, 'get', '/starting-roles/VIEWER/controls').then(({ controls }) => expect(controls.map(({ code }: { code: string }) => code)).toContain('office:places'));

  await panel(page).getByTestId('open-button-places').click();
  await expect(field(page, 'buttons[0].id')).toBeDisabled();
  await panel(page).getByTestId('action-delete-button').click();
  await expect(names(page, 'LIST')).toHaveText(['People']);
  await save(page);
  expect((await buttonsOf(page, 'ADM_ORG_OFC')).buttons).toHaveLength(1);
  await reset(page, 'ADM_ORG_OFC');
});

test('buttons AC-6, AC-7 the button of a page gets conditions, is not shown, and goes back to standard', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_USR');
  await reset(page, 'ADM_ORG_USR');
  // Enter on the cell opens the same.
  await cell(page, 'ADM_ORG_USR', 'buttons').click();
  await page.keyboard.press('Enter');
  await expect(names(page, 'PANEL')).toHaveText(['New password link']);
  await panel(page).getByTestId('open-button-password-link').click();
  await expect(field(page, 'buttons[0].function')).toBeDisabled();
  await expect(panel(page).getByTestId('action-delete-button')).toHaveCount(0);
  await expect(panel(page).getByTestId('action-to-standard')).toHaveCount(0);
  await field(page, 'buttons[0].name').fill('Send a link');
  await panel(page).getByTestId('action-add-condition').click();
  await choose(page, panel(page).getByTestId('condition-1-field'), 'Email');
  await choose(page, panel(page).getByTestId('condition-1-comparison'), 'is one of');
  await field(page, 'buttons[0].conditions[1].values').fill('a@x.example, b@x.example');
  await panel(page).getByRole('radio', { name: 'Grey, with a reason' }).click();
  await panel(page).getByTestId('action-save-buttons').click();
  await expect(panel(page).getByText('Required')).toHaveCount(1);
  await field(page, 'buttons[0].reason').fill('Only for some');
  await field(page, 'buttons[0].shown').click();
  await save(page);
  await expect(place(page, 'PANEL')).toContainText('Not shown');
  await expect(place(page, 'PANEL')).toContainText('Changed');
  const [{ values }] = (await buttonsOf(page, 'ADM_ORG_USR')).buttons;
  expect(values).toMatchObject({ name: 'Send a link', shown: false, otherwise: 'GREY', reason: 'Only for some',
    conditions: [{ field: 'active', comparison: 'IS', values: ['true'] }, { field: 'email', comparison: 'ONE_OF', values: ['a@x.example', 'b@x.example'] }] });

  await panel(page).getByTestId('open-button-password-link').click();
  await panel(page).getByTestId('action-to-standard').click();
  await expect(field(page, 'buttons[0].name')).toHaveValue('New password link');
  await panel(page).getByTestId('action-all-buttons').click();
  await expect(place(page, 'PANEL')).not.toContainText('Changed');
  await save(page);
  const [{ values: now, standard }] = (await buttonsOf(page, 'ADM_ORG_USR')).buttons;
  expect(now).toEqual(standard);
});

test('buttons that wait are asked about, discarded, and not written over those of somebody else', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_OFC');
  await reset(page, 'ADM_ORG_OFC');
  await openButtons(page, 'ADM_ORG_OFC');
  await panel(page).getByTestId('action-add-button').click();
  await field(page, 'buttons[0].name').fill('Partners');
  // A look at the details loses nothing, and a click on the list asks.
  await panel(page).getByTestId('view-details').click();
  await panel(page).getByTestId('view-buttons').click();
  await expect(field(page, 'buttons[0].name')).toHaveValue('Partners');
  await cell(page, 'ADM_ORG_OFC', 'name').click();
  await page.getByRole('alertdialog').getByTestId('action-cancel').click();
  await expect(field(page, 'buttons[0].name')).toHaveValue('Partners');
  await panel(page).getByTestId('action-discard-buttons').click();
  await page.getByRole('alertdialog').getByTestId('action-confirm').click();
  await expect(names(page, 'LIST')).toHaveCount(0);
  await expect(panel(page).getByTestId('action-save-buttons')).toBeDisabled();

  await panel(page).getByTestId('action-add-button').click();
  await field(page, 'buttons[0].id').fill('partners');
  await field(page, 'buttons[0].name').fill('Partners');
  await field(page, 'buttons[0].target').fill('MDM_CMP_PTN');
  await page.getByRole('option', { name: /MDM_CMP_PTN/ }).click();
  const { version } = await buttonsOf(page, 'ADM_ORG_OFC');
  const theirs = { id: 'theirs', name: 'Theirs', function: 'open-program', target: 'MDM_CMP_PTN', names: {}, icon: 'none', style: 'NORMAL', place: 'LIST', group: '', shown: true, conditions: [], otherwise: 'HIDDEN', reason: '', reasons: {} };
  await call(page, 'put', '/programs/ADM_ORG_OFC/buttons', { version, controls: null, groups: [], buttons: [theirs] });
  await panel(page).getByTestId('action-save-buttons').click();
  await confirmSave(page);
  await panel(page).getByTestId('action-reload').click();
  await page.getByRole('alertdialog').filter({ visible: true }).getByTestId('action-confirm').click();
  await expect(names(page, 'LIST')).toHaveText(['Theirs']);
  await reset(page, 'ADM_ORG_OFC');

  // The table has the first word while it holds changes of the same program.
  await panel(page).getByTestId('action-close-panel').click();
  await typeInto(page, 'ADM_ORG_OFC', 'name', 'Places');
  await openButtons(page, 'ADM_ORG_OFC');
  await expect(panel(page).getByText('The table has changes of this program')).toBeVisible();
});

test('menu AC-24, AC-35 the rights of an added program are entered in its panel once it is saved', async ({ page }) => {
  const code = programCode();
  const thing = `${code.slice(-3).toLowerCase()}x`;
  await open(page, '/system/en/programs?q=MDM_CMP');
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.reload();
  await expect(cell(page, code, 'buttons')).toHaveText('No buttons');
  await openButtons(page, code);
  await expect(panel(page).getByText('This version has no page for this program')).toBeVisible();
  await expect(panel(page).getByTestId('action-add-button')).toHaveCount(0);
  const add = panel(page).getByTestId('action-add-control');
  await add.click();
  await expect(field(page, 'controls[0].code')).toHaveValue(`${code.slice(-3).toLowerCase()}:read`);
  await expect(field(page, 'controls[0].name')).toHaveValue('Open');
  await field(page, 'controls[0].code').fill(`${thing}:look`);
  await add.click();
  await expect(field(page, 'controls[1].code')).toHaveValue(`${thing}:`);
  await panel(page).getByTestId('action-save-buttons').click();
  await expect(panel(page).getByText('One right must be “read”')).toBeVisible();
  await expect(panel(page).getByText('Two words in small letters')).toBeVisible();
  await field(page, 'controls[0].code').fill(`${thing}:read`);
  await field(page, 'controls[1].code').fill('partner:write');
  await expect(panel(page).getByText('This code is already used.')).toBeVisible();
  await field(page, 'controls[1].code').fill(`${thing}:write`);
  await field(page, 'controls[1].name').fill('Plan');
  await field(page, 'controls[1].names').fill('Lên lịch');
  await save(page);
  await expect(cell(page, code, 'buttons')).toHaveText('Open, Plan');
  expect((await buttonsOf(page, code)).controls[1]).toEqual({ code: `${thing}:write`, name: 'Plan', names: { vi: 'Lên lịch' } });
  await panel(page).getByTestId('action-remove-control-1').click();
  await save(page);
  expect((await buttonsOf(page, code)).controls).toHaveLength(1);
  await call(page, 'delete', `/programs/${code}`);
});
