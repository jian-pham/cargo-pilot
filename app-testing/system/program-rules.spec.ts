import { expect, type Page, test } from '@playwright/test';
import { call, choose, open, panel } from './session';

// They change the rules of the same program, so they take turns.
test.describe.configure({ mode: 'default' });

const RULES = '/programs/MDM_CMP_PTN/rules';
const TAX_ID_NEEDED = {
  id: null, name: 'Tax id needed', state: 'OFF', companies: ['acme'], action: 'REFUSE', field: 'taxId', value: null, message: 'An active partner needs a tax id', messages: {},
  conditions: [{ field: 'active', comparison: 'IS', values: ['true'] }, { field: 'taxId', comparison: 'EMPTY', values: [] }],
};
const field = (page: Page, name: string) => panel(page).getByTestId(`field-${name}`);
const group = (page: Page, action: string) => panel(page).getByTestId(`rules-${action}`);
const names = (page: Page, action: string) => group(page, action).locator('[data-testid="open-rule"] > span:first-child');
const question = (page: Page) => page.getByRole('alertdialog');

async function set(page: Page, ...rules: object[]) {
  const { number } = await call(page, 'get', RULES);
  return call(page, 'put', RULES, { number, rules });
}
async function openRules(page: Page, code = 'MDM_CMP_PTN') {
  await page.locator(`.gn-pane-center [data-row-id="${code}"]`).getByRole('gridcell').first().click({ button: 'right' });
  await page.locator('[data-id="action-row-detail"]').click();
  await panel(page).getByTestId('view-rules').click();
}
async function save(page: Page) {
  await panel(page).getByTestId('action-save-rules').click();
  await question(page).getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
}

test.afterEach(async ({ page }) => { await set(page); });

test('AC-1, AC-6 a rule is put together from lists, corrected, and saved after a question that names it', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await set(page);
  await openRules(page);
  await expect(group(page, 'REFUSE')).toContainText('No rules');
  await expect(panel(page).getByTestId('action-save-rules')).toBeDisabled();

  await panel(page).getByTestId('action-add-rule').click();
  await panel(page).getByTestId('action-save-rules').click();
  await expect(panel(page).getByText('Nothing was saved. Correct what is marked')).toBeVisible();
  await expect(panel(page).getByText('Add a condition')).toHaveCount(2);
  await field(page, 'rules[0].name').fill('Tax id needed');
  await panel(page).getByRole('radio', { name: 'On', exact: true }).click();
  await panel(page).getByRole('radio', { name: 'Only chosen ones' }).click();
  await expect(panel(page).getByText('Choose at least one.')).toBeVisible();
  await panel(page).getByTestId('field-rules[0].companies-acme').click();
  await panel(page).getByTestId('action-add-condition').click();
  await choose(page, panel(page).getByTestId('condition-0-field'), 'Active');
  await choose(page, field(page, 'rules[0].conditions[0].values'), 'Yes');
  await panel(page).getByTestId('action-add-condition').click();
  await choose(page, panel(page).getByTestId('condition-1-field'), 'Tax ID');
  await choose(page, panel(page).getByTestId('condition-1-comparison'), 'is empty');
  await choose(page, field(page, 'rules[0].field'), 'Tax ID');
  await field(page, 'rules[0].message').fill('An active partner needs a tax id');
  await expect(panel(page).getByText('Nothing was saved')).toHaveCount(0);

  await panel(page).getByTestId('action-save-rules').click();
  await expect(question(page)).toContainText('can stop the work of a company: “Tax id needed” (ACME).');
  await question(page).getByTestId('action-confirm').click();
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
  await expect(names(page, 'REFUSE')).toHaveText(['Tax id needed']);
  const [{ rule }] = (await call(page, 'get', RULES)).rules;
  expect(rule).toEqual({ ...TAX_ID_NEEDED, id: rule.id, state: 'ON' });

  // Nothing about it changed, so the next question is the usual one.
  await panel(page).getByTestId('action-add-rule').click();
  await field(page, 'rules[1].name').fill('Usual address');
  await choose(page, field(page, 'rules[1].action'), 'Fill in');
  await choose(page, field(page, 'rules[1].field'), 'Email');
  await field(page, 'rules[1].value').fill('no mail');
  await panel(page).getByTestId('action-save-rules').click();
  await expect(question(page)).toContainText('What you entered will be saved.');
  await question(page).getByTestId('action-confirm').click();
  await expect(field(page, 'rules[1].value')).toHaveAccessibleDescription(/valid/);
  await field(page, 'rules[1].value').fill('office@example.test');
  await save(page);
  await expect(names(page, 'FILL')).toHaveText(['Usual address']);
});

test('AC-2 rules are moved among those that do the same', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  const fill = (name: string) => ({ ...TAX_ID_NEEDED, name, companies: null, action: 'FILL', field: 'address', value: name, message: null, conditions: [] });
  await set(page, fill('A'), TAX_ID_NEEDED, fill('B'));
  await openRules(page);
  await expect(names(page, 'FILL')).toHaveText(['A', 'B']);
  await group(page, 'FILL').getByRole('button', { name: 'Move B up' }).click();
  await expect(names(page, 'FILL')).toHaveText(['B', 'A']);
  const items = group(page, 'FILL').getByRole('listitem');
  await items.last().dragTo(items.first());
  await expect(names(page, 'FILL')).toHaveText(['A', 'B']);
  await expect(panel(page).getByTestId('action-save-rules')).toBeDisabled();
  await group(page, 'FILL').getByRole('button', { name: 'Move A down' }).click();
  await save(page);
  expect((await call(page, 'get', RULES)).rules.map(({ rule }: { rule: { name: string } }) => rule.name)).toEqual(['B', 'Tax id needed', 'A']);
});

test('AC-3 a rule is tried on values that are typed in, before it is saved', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await set(page, { ...TAX_ID_NEEDED, state: 'DRAFT' });
  await openRules(page);
  await group(page, 'REFUSE').getByTestId('open-rule').click();
  await panel(page).getByTestId('action-open-trial').click();
  const answer = panel(page).getByTestId('trial-answer');
  await panel(page).getByTestId('action-try').click();
  await expect(answer).toContainText('The rule does nothing with these values.');
  await choose(page, panel(page).getByTestId('trial-now-active'), 'Yes');
  await expect(answer).toHaveCount(0);
  await panel(page).getByTestId('action-try').click();
  await expect(answer).toContainText('Not saved. At Tax ID: An active partner needs a tax id');
  // What stands in the form counts. Enter in a box tries, and does not save.
  await field(page, 'rules[0].message').fill('Another text');
  await panel(page).getByTestId('trial-now-name').press('Enter');
  await expect(answer).toContainText('Another text');
  await expect(question(page)).toHaveCount(0);

  await choose(page, panel(page).getByTestId('condition-0-field'), 'Name');
  await choose(page, panel(page).getByTestId('condition-0-comparison'), 'was changed');
  await panel(page).getByTestId('trial-now-name').fill('New');
  await panel(page).getByTestId('action-try').click();
  await expect(answer).toContainText('does nothing');
  await panel(page).getByTestId('trial-stored').click();
  await panel(page).getByTestId('trial-before-name').fill('Old');
  await panel(page).getByTestId('action-try').click();
  await expect(answer).toContainText('Another text');
});

test('AC-4 an earlier version is put into the form, and counts once it is saved', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  const { rules: [{ rule }] } = await set(page, TAX_ID_NEEDED);
  await set(page, { ...rule, message: 'Changed later', state: 'ON' });
  await openRules(page);
  await group(page, 'REFUSE').getByTestId('open-rule').click();
  await panel(page).getByTestId('action-open-versions').click();
  const versions = panel(page).getByTestId('rule-versions').getByRole('listitem');
  await expect(versions).toHaveCount(2);
  await expect(versions.first()).toContainText('As it is now');
  await expect(versions.last()).toContainText('Active is Yes; Tax ID is empty; → Refuse, Tax ID: An active partner needs a tax id');
  await versions.last().getByTestId('action-use-version').click();
  await expect(field(page, 'rules[0].message')).toHaveValue('An active partner needs a tax id');
  await save(page);
  expect((await call(page, 'get', RULES)).rules[0].rule).toEqual(rule);
});

test('a program whose record takes no rules says so', async ({ page }) => {
  await open(page, '/system/en/programs?q=ADM_ORG_OFC');
  await openRules(page, 'ADM_ORG_OFC');
  await expect(panel(page).getByText('takes no rules in this version')).toBeVisible();
  await expect(panel(page).getByTestId('action-add-rule')).toHaveCount(0);
});

test('somebody else was faster: nothing is saved, and their rules can be loaded', async ({ page }) => {
  await open(page, '/system/en/programs?q=MDM_CMP_PTN');
  await set(page, TAX_ID_NEEDED);
  await openRules(page);
  await group(page, 'REFUSE').getByTestId('open-rule').click();
  await field(page, 'rules[0].name').fill('Mine');
  await set(page);
  await panel(page).getByTestId('action-save-rules').click();
  await question(page).getByTestId('action-confirm').click();
  await panel(page).getByTestId('action-reload').click();
  await question(page).getByTestId('action-confirm').click();
  await expect(group(page, 'REFUSE')).toContainText('No rules');
});
