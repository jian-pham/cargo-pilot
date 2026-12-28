import { type APIRequestContext, expect, test } from '@playwright/test';
import { confirmSave, openScreen, panel, signIn } from './session';

// They set the rules of the same program, so they take turns.
test.describe.configure({ mode: 'default' });

/** Sets the logic of partners as the system administrator. Only for a company that no other test uses. */
async function system(request: APIRequestContext) {
  const login = await request.post('/api/system/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
  return async (...rules: object[]) => {
    const path = '/api/system/programs/MDM_CMP_PTN/rules';
    const { number } = (await (await request.get(path, { headers })).json()).data;
    const answer = await request.put(path, { headers, data: { number, rules: rules.map((rule) => ({ id: null, state: 'ON', companies: ['globex'], conditions: [], messages: {}, ...rule })) } });
    expect(answer.ok(), await answer.text()).toBe(true);
  };
}
const empty = (field: string) => [{ field, comparison: 'EMPTY', values: [] }];
const uniqueCode = () => `R${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase();

test('AC-1, AC-2, AC-7 a rule refuses at its field, one fills in, and a warning asks before it lets the user go on', async ({ page, request }) => {
  const set = await system(request);
  try {
    await set(
      { name: 'E2E address', action: 'FILL', field: 'address', value: 'Mexico' },
      { name: 'E2E tax id', action: 'REFUSE', field: 'taxId', message: 'E2E: a tax id is needed', conditions: empty('taxId') },
      { name: 'E2E email', action: 'WARN', field: 'email', message: 'E2E: this partner has no mail', conditions: empty('email') },
    );
    await page.goto('/login');
    await signIn(page, 'globex', 'admin');
    await openScreen(page, 'MDM_CMP_PTN');
    await page.getByTestId('action-new').filter({ visible: true }).click();
    const code = uniqueCode();
    await panel(page).getByLabel('Code').fill(code);
    await panel(page).getByLabel('Name', { exact: true }).fill('Rules of E2E');
    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    await expect(panel(page).getByTestId('field-taxId')).toHaveAccessibleDescription('E2E: a tax id is needed');
    // Nothing is asked about warnings while something is refused.
    await expect(page.getByRole('alertdialog')).toHaveCount(0);

    await panel(page).getByTestId('field-taxId').fill('T1');
    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    const question = page.getByRole('alertdialog').filter({ hasText: 'Save anyway?' });
    await expect(question).toContainText('E2E: this partner has no mail');
    await question.getByTestId('action-cancel').click();
    await expect(panel(page).getByLabel('Email')).toHaveAccessibleDescription('E2E: this partner has no mail');
    await expect(panel(page).getByTestId('field-taxId')).toHaveValue('T1');

    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    await expect(question).toBeVisible();
    await question.getByTestId('action-confirm').click();
    // Read again, with what the rule filled in.
    await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
    await expect(panel(page).getByTestId('action-edit')).toBeVisible();
    await expect(panel(page)).toContainText('Mexico');
  } finally {
    await set();
  }
});
