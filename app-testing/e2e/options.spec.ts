import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { type APIRequestContext, type Browser, expect, type Page, test } from '@playwright/test';
import { closePanel, confirmSave, openMenu, openRow, openScreen, panel, rowEntry, search, signIn } from './session';

/** AC numbers: app-document/01-business/tenant-options.md. In globex, because a company's options change the lists of every test in it. */
test.describe.configure({ mode: 'serial' });

const saved = (page: Page, method: string) => page.waitForResponse((answer) => answer.url().includes('/api/options/') && answer.request().method() === method && answer.ok());

async function choose(page: Page, option: string, entry: string | RegExp, method: string) {
  const done = saved(page, method);
  await page.getByTestId(option).click();
  await page.getByRole('option', { name: entry, exact: typeof entry === 'string' }).click();
  await done;
}

/** How many rows the next page of partners was asked to have. */
async function rowsOfNextPage(page: Page) {
  const answer = page.waitForResponse((response) => /\/api\/partners\?.*page=1/.test(response.url()) && response.ok());
  await page.getByTestId('action-next').click();
  return ((await (await answer).json()) as { meta: { size: number } }).meta.size;
}

test('ac3 ac11 an administrator sets the rows of all lists, and others for one of them', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  const all = page.getByTestId('option-page-size-block:list');
  const partners = page.getByTestId('option-page-size-MDM_CMP_PTN');
  await expect(all).toBeVisible();
  await page.getByTestId('screens-page-size').click();
  // An earlier run may have been stopped halfway.
  if (!/As above/.test(await partners.innerText())) await choose(page, 'option-page-size-MDM_CMP_PTN', /As above/, 'DELETE');
  if (!/Default/.test(await all.innerText())) await choose(page, 'option-page-size-block:list', /Default/, 'DELETE');

  await choose(page, 'option-page-size-block:list', '20', 'PUT');
  await expect(all).toHaveText(/^20\D*$/);
  await expect(partners).toContainText('As above (20)');
  await openScreen(page, 'MDM_CMP_PTN');
  expect(await rowsOfNextPage(page)).toBe(20);

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await choose(page, 'option-page-size-MDM_CMP_PTN', '100', 'PUT');
  await expect(page.getByTestId('screens-page-size')).toContainText('1 differs');
  await page.reload();
  await expect(all).toHaveText(/^20\D*$/);
  await page.getByTestId('screens-page-size').click();
  await expect(partners).toHaveText(/^100\D*$/);

  await choose(page, 'option-page-size-MDM_CMP_PTN', /As above/, 'DELETE');
  await choose(page, 'option-page-size-block:list', /Default/, 'DELETE');
  await expect(partners).toContainText('As above (50)');
});

test('ac10 a downloaded file is changed, compared and loaded, and a wrong one changes nothing', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  const all = page.getByTestId('option-page-size-block:list');
  await expect(all).toBeVisible();
  // The job looks once when the application starts, so a new database has one as well.
  await expect(page.getByRole('gridcell', { name: /^Week from/ }).first()).toBeVisible();

  const waiting = page.waitForEvent('download');
  await page.getByTestId('action-download').click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^options-globex-\d+\.json$/);
  const file = JSON.parse(await readFile(await download.path(), 'utf8')) as { tenant: string; sections: Record<string, unknown> };
  const load = (content: object) => page.getByTestId('option-file').setInputFiles({ name: 'changed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) });
  const dialog = page.getByRole('dialog');

  await load({ ...file, sections: { 'block:list': { 'page-size': { value: 33 } } } });
  await expect(dialog.getByText(/block:list\.page-size/)).toBeVisible();
  await expect(dialog.getByTestId('action-confirm-load')).toHaveCount(0);
  await dialog.getByTestId('action-cancel').click();

  await load({ ...file, tenant: 'acme' });
  await expect(dialog.getByText(/belongs to the company acme/)).toBeVisible();
  await dialog.getByTestId('action-cancel').click();

  // Two values that cannot both be there already, whatever an earlier run left.
  const value = /^20\D*$/.test(await all.innerText()) ? 100 : 20;
  await load({ ...file, sections: { 'block:list': { 'page-size': { value } } } });
  await expect(dialog.getByTestId('differences')).toContainText(`then: ${value}`);
  await expect(dialog.getByTestId('action-download-current')).toBeVisible();
  await dialog.getByTestId('action-confirm-load').click();
  await expect(dialog).toHaveCount(0);
  await expect(all).toHaveText(new RegExp(`^${value}\\D*$`));

  // AC-9: the backup was made before that. The newest stands first, and there is one more with each week.
  await openMenu(page, page.getByRole('row').filter({ hasText: 'Week from' }).first());
  await rowEntry(page, 'detail').click();
  const panel = page.getByTestId('record-panel');
  await expect(panel.getByTestId('differences')).toContainText(`Now: ${value}`);
  await panel.getByTestId('action-restore').click();
  await expect(panel).toHaveCount(0);
  await expect(all).not.toHaveText(new RegExp(`^${value}\\D*$`));
});

/** Lets an option follow the product, whatever an earlier run left. */
async function reset(page: Page, option: string) {
  if (!/Default/.test(await page.getByTestId(option).innerText())) await choose(page, option, /Default/, 'DELETE');
}

test('ac3 ac14 a company requires one field of a form and hides another, and an open form stays as it is', async ({ page }) => {
  const [taxId, email] = ['option-field.taxId.use-MDM_CMP_PTN', 'option-field.email.use-MDM_CMP_PTN'];
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  await expect(page.getByTestId(taxId)).toBeVisible();
  await reset(page, taxId);
  await reset(page, email);

  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  const code = `OPT-${Date.now().toString(36).toUpperCase()}`;
  await panel(page).getByTestId('field-code').fill(code);
  await panel(page).getByTestId('field-name').fill('Partner of the options test');
  await panel(page).getByTestId('field-email').fill('kept@example.com');

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await choose(page, taxId, 'Required', 'PUT');
  await choose(page, email, 'Hidden', 'PUT');

  // AC-14: what is being typed stays as it was, but the backend goes by what counts now.
  await page.getByTestId('tab-MDM_CMP_PTN').click();
  await expect(panel(page).getByTestId('field-email')).toHaveValue('kept@example.com');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByTestId('field-taxId')).toHaveAttribute('aria-invalid', 'true');
  await panel(page).getByTestId('field-taxId').fill('T1');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
  await expect(panel(page)).toContainText('T1');
  await expect(panel(page)).not.toContainText('kept@example.com');

  // A form opened now asks for the one and does not show the other, whose value stays.
  await panel(page).getByTestId('action-edit').click();
  await expect(panel(page).getByTestId('field-taxId')).toHaveValue('T1');
  await expect(panel(page).getByTestId('field-email')).toHaveCount(0);
  await panel(page).getByTestId('field-taxId').fill('');
  await panel(page).getByTestId('action-submit').click();
  await expect(panel(page).getByTestId('field-taxId')).toHaveAccessibleDescription('Required');
  await panel(page).getByTestId('field-taxId').fill('T2');
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await reset(page, taxId);
  await reset(page, email);
  await page.goto('/u/0/en/MDM_CMP_PTN');
  await search(page, code);
  await openRow(page, code);
  await expect(panel(page)).toContainText('kept@example.com');
  await expect(panel(page)).toContainText('T2');
});

test('ac3 a new location starts with the country that the company offers first', async ({ page }) => {
  const country = page.getByTestId('option-field.country.initial-MDM_LOC_LCN');
  const offer = async (text: string, entry: RegExp, method: string) => {
    const done = saved(page, method);
    await country.fill(text);
    await page.getByRole('option', { name: entry }).click();
    await done;
  };
  await page.goto('/login?redirect=/u/0/en/ADM_SYS_OPT');
  await signIn(page, 'globex', 'admin');
  await expect(country).toBeVisible();
  // An earlier run may have been stopped halfway.
  if (!/Default/.test(await country.inputValue())) await offer('Default', /^Default/, 'DELETE');
  await offer('Singap', /Singapore/, 'PUT');
  await expect(country).toHaveValue('Singapore (SG)');

  await openScreen(page, 'MDM_LOC_LCN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(panel(page).getByTestId('field-country')).toHaveValue('Singapore (SG)');
  await expect(panel(page).getByTestId('field-timeZone')).toHaveValue('Asia/Singapore');
  // The country of a code goes before the offered one, and takes the time zone along.
  await panel(page).getByTestId('field-code').fill('VNSGN');
  await expect(panel(page).getByTestId('field-country')).toHaveValue('Vietnam (VN)');
  await expect(panel(page).getByTestId('field-timeZone')).toHaveValue('Asia/Ho_Chi_Minh');

  await page.getByTestId('tab-ADM_SYS_OPT').click();
  await offer('Default', /^Default/, 'DELETE');
  await expect(country).toHaveValue('Default (nothing)');
});

/** Calls the backend as this user. */
async function caller(request: APIRequestContext, tenant: string, loginId: string) {
  const login = await request.post('/api/auth/login', { data: { tenant, loginId, password: 'cargopilot' } });
  const headers = { authorization: `Bearer ${(await login.json()).data.accessToken}` };
  return async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, data?: object) => {
    const answer = await request.fetch(`/api${path}`, { method, headers: { ...headers, 'Idempotency-Key': randomUUID() }, data });
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return answer.status() === 204 ? null : (await answer.json()).data;
  };
}

/** 02-design/screen-setup.md. */
test.describe('setting up a screen', () => {
  /** Whatever these tests set, also when an earlier run was stopped halfway. */
  async function restore(request: APIRequestContext) {
    const admin = await caller(request, 'globex', 'admin');
    for (const name of ['columns', 'label.taxId', 'field.email.use']) await admin('DELETE', `/options/MDM_CMP_PTN/${name}`);
    for (const user of ['admin', 'viewer']) await (await caller(request, 'globex', user))('DELETE', '/settings/MDM_CMP_PTN/own-columns');
  }
  test.beforeEach(({ request }) => restore(request));
  test.afterEach(({ request }) => restore(request));

  const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');
  const headings = (page: Page) => shown(page).getByRole('columnheader').filter({ hasText: /\S/ });
  const PRODUCT = ['Code', 'Name', 'Partner group', 'Tax ID', 'Email', 'Status'];
  const question = (page: Page) => page.getByRole('alertdialog').filter({ visible: true });

  async function open(page: Page, user: string, address = 'MDM_CMP_PTN') {
    await page.goto(`/login?redirect=${encodeURIComponent(`/u/0/en/${address}`)}`);
    await signIn(page, 'globex', user);
  }
  /** The mode, from the menu below the list. */
  async function enter(page: Page) {
    await shown(page).getByTestId('action-columns').click();
    await page.getByTestId('action-set-up').click();
    await expect(shown(page).getByTestId('setup-panel')).toBeVisible();
  }
  /** Saves what waits in the panel. `says` stands in the question. */
  async function saveSetup(page: Page, says: string | RegExp = /Everybody in your company/) {
    await page.getByTestId('action-setup-save').click();
    await expect(question(page)).toContainText(says);
    await confirmSave(page);
    await expect(page.getByTestId('action-setup-save')).toHaveCount(0);
  }
  async function inAnotherBrowser(browser: Browser, work: (page: Page) => Promise<void>) {
    const context = await browser.newContext();
    try { await work(await context.newPage()); } finally { await context.close(); }
  }

  test('ac3 a company arranges and locks the columns of a list, and unlocks them again', async ({ page, browser }) => {
    await open(page, 'admin');
    await enter(page);
    await expect(page).toHaveURL(/\/partners\?setup=1$/);
    await expect(headings(page)).toHaveText(PRODUCT);
    await headings(page).nth(5).dragTo(headings(page).nth(0), { targetPosition: { x: 4, y: 10 } });
    await expect(headings(page)).toHaveText(['Status', 'Code', 'Name', 'Partner group', 'Tax ID', 'Email']);
    await headings(page).nth(5).click();
    await page.getByTestId('setup-hidden').click();
    const arranged = ['Status', 'Code', 'Name', 'Partner group', 'Tax ID'];
    await expect(headings(page)).toHaveText(arranged);
    await page.getByTestId('setup-all').click();
    await expect(page.getByTestId('setup-choose-email')).toContainText('Hidden');
    await page.getByTestId('setup-lock').click();
    await saveSetup(page, /until you unlock it/);

    await inAnotherBrowser(browser, async (other) => {
      await open(other, 'viewer');
      await expect(headings(other)).toHaveText(arranged);
      await other.getByTestId('action-columns').click();
      await expect(other.getByText('Your company decides about these columns.')).toBeVisible();
      await expect(other.getByRole('menuitemcheckbox', { name: 'Tax ID' })).toBeDisabled();
      await expect(other.getByTestId('action-set-up')).toHaveCount(0);
    });

    await page.getByTestId('action-setup-done').click();
    await expect(page).toHaveURL(/\/partners$/);
    await expect(headings(page)).toHaveText(arranged);
    // The way back stands in the same menu, or nobody could unlock.
    await enter(page);
    await page.getByTestId('setup-lock').click();
    await saveSetup(page);
    await inAnotherBrowser(browser, async (other) => {
      await open(other, 'viewer');
      await expect(headings(other)).toHaveText(arranged);
      await other.getByTestId('action-columns').click();
      await expect(other.getByRole('menuitemcheckbox', { name: 'Tax ID' })).toBeEnabled();
    });

    await page.getByTestId('action-columns-back').click();
    await question(page).getByTestId('action-confirm').click();
    await expect(headings(page)).toHaveText(PRODUCT);
  });

  test('ac3 ac5 ac14 a company renames a field, an open form keeps its names, and everything opened later has the new one', async ({ page }) => {
    await open(page, 'admin');
    await page.getByTestId('action-new').click();
    const code = `SET-${Date.now().toString(36).toUpperCase()}`;
    await panel(page).getByTestId('field-code').fill(code);
    await panel(page).getByTestId('field-name').fill('Partner of the setup test');
    await panel(page).getByTestId('field-taxId').fill('T1');
    // Other specs may make globex ask for these for a while.
    const email = panel(page).getByTestId('field-email');
    if (await email.count()) await email.fill('setup@example.com');

    // In a second tab with the same list, so that the form stays open.
    await page.getByTestId('tab-MDM_CMP_PTN').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    await expect(page).toHaveURL(/[?&]i=2/);
    // The address goes ahead of the screen: until the copy is there, the panel in sight is the one of the first tab.
    await expect(shown(page).getByTestId('field-code')).toHaveValue('');
    await closePanel(page);
    await enter(page);
    await page.getByTestId('setup-view-form').click();
    await page.getByTestId('setup-field-taxId').click();
    const name = page.getByTestId('setup-name');
    await name.fill('VAT <number>');
    await page.getByTestId('action-setup-save').click();
    await confirmSave(page);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveValue('VAT <number>');
    await name.fill('VAT number');
    await saveSetup(page);
    await expect(page.getByTestId('setup-panel')).toContainText('Our name: Tax ID');
    await expect(shown(page).locator('label[title="Tax ID"]')).toHaveText('VAT number');
    await page.getByTestId('action-setup-done').click();
    await expect(headings(page)).toHaveText(PRODUCT.map((one) => (one === 'Tax ID' ? 'VAT number' : one)));

    // AC-14
    await page.getByTestId('tab-MDM_CMP_PTN').click();
    await expect(panel(page).getByText('Tax ID', { exact: true })).toBeVisible();
    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
    await expect(panel(page).locator('dt[title="Tax ID"]')).toHaveText('VAT number');
    await panel(page).getByTestId('action-edit').click();
    await expect(panel(page).locator('label[title="Tax ID"]')).toHaveText('VAT number');
    await panel(page).getByTestId('field-taxId').fill('T2');
    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();
    await panel(page).getByTestId('view-history').click();
    await expect(panel(page).getByTestId('change-taxId').first()).toHaveText('VAT number: T1 → T2');
  });

  test('ac3 a field that is hidden is marked at once and can be brought back, and nothing is given up without a question', async ({ page }) => {
    const waits = async () => { await page.getByTestId('setup-choose-status').click(); await page.getByTestId('setup-name').fill('State'); };
    await open(page, 'admin');
    await expect(headings(page)).toHaveText(PRODUCT);
    await enter(page);
    // No record is made here.
    await page.keyboard.press('Alt+n');
    await expect(page.getByTestId('record-panel')).toHaveCount(0);
    await expect(page.getByTestId('action-new')).toHaveCount(0);

    await page.getByTestId('setup-view-form').click();
    await page.getByTestId('setup-field-email').click();
    await choose(page, 'option-field.email.use-MDM_CMP_PTN', 'Hidden', 'PUT');
    const field = page.getByTestId('setup-field-email').locator('..');
    await expect(field).toContainText('Hidden');
    await choose(page, 'option-field.email.use-MDM_CMP_PTN', 'Required', 'PUT');
    await expect(field).toContainText('Required');
    await choose(page, 'option-field.email.use-MDM_CMP_PTN', /Default/, 'DELETE');
    await expect(field).not.toContainText('Required');

    // "Done", and Back.
    await page.getByTestId('setup-view-list').click();
    await waits();
    await page.getByTestId('action-setup-done').click();
    await question(page).getByTestId('action-cancel').click();
    await expect(page).toHaveURL(/setup=1$/);
    await expect(page.getByTestId('setup-name')).toHaveValue('State');
    await expect(question(page)).toHaveCount(0);
    await page.goBack();
    await expect(question(page)).toHaveCount(1);
    await question(page).getByTestId('action-confirm').click();
    await expect(page.getByTestId('setup')).toHaveCount(0);
    await expect(headings(page)).toHaveText(PRODUCT);

    // The link on the options screen leads to the tab with a form that is not saved.
    await page.getByTestId('action-new').click();
    await panel(page).getByTestId('field-name').fill('Do not lose me');
    await openScreen(page, 'ADM_SYS_OPT', 'ADM');
    await page.getByTestId('action-set-up-MDM_CMP_PTN').click();
    await expect(question(page)).toHaveCount(1);
    await question(page).getByTestId('action-cancel').click();
    await expect(panel(page).getByTestId('field-name')).toHaveValue('Do not lose me');
    await page.getByTestId('tab-ADM_SYS_OPT').click();
    await page.getByTestId('action-set-up-MDM_CMP_PTN').click();
    await question(page).getByTestId('action-confirm').click();
    await expect(page.getByTestId('setup-panel')).toBeVisible();
    await expect(page).toHaveURL(/\/partners\?setup=1$/);
  });

  test('ac4 only whoever may set options and open the screen gets into the mode', async ({ page, request }) => {
    const call = await caller(request, 'acme', 'admin');
    const name = `e2e-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const { role } = await call('POST', '/roles', { code: name.toUpperCase(), name, controls: ['partner:read', 'option:read'] });
    const { user, link } = await call('POST', '/users', { loginId: name, displayName: name, email: `${name}@example.com`, office: 'SGN', roles: [name.toUpperCase()], language: 'en' });
    expect((await request.post('/api/auth/password-link', { data: { tenant: 'acme', token: String(link).split('#acme.')[1], password: 'a long password' } })).status()).toBe(204);
    const usual = async () => {
      await page.goto('/u/0/en/partners?setup=1');
      await expect(page.getByTestId('search')).toBeVisible();
      await expect(page.getByTestId('setup')).toHaveCount(0);
      await page.getByTestId('action-columns').click();
      await expect(page.getByRole('menuitem', { name: "Back to the company's columns" })).toBeVisible();
      await expect(page.getByTestId('action-set-up')).toHaveCount(0);
      await page.keyboard.press('Escape');
    };
    try {
      await page.goto('/login');
      await signIn(page, 'acme', name, 'a long password');
      await usual();
      const { role: without } = await call('PUT', `/roles/${role.id}/controls`, { controls: ['partner:read'], version: role.version });
      await usual();
      // The options without the screen itself.
      await call('PUT', `/roles/${role.id}/controls`, { controls: ['option:read', 'option:write'], version: without.version });
      await page.goto('/u/0/en/ADM_SYS_OPT');
      await expect(page.getByTestId('option-field.taxId.use-MDM_CMP_PTN')).toBeVisible();
      await expect(page.getByTestId('action-set-up-MDM_CMP_PTN')).toHaveCount(0);
    } finally {
      // The package has a limit of active users.
      const { version } = await call('GET', `/users/${user.id}`);
      await call('PUT', `/users/${user.id}`, { displayName: name, email: user.email, office: 'SGN', roles: [name.toUpperCase()], language: 'en', active: false, version });
    }
  });

  test('ac9 what a file would change in columns and names is said in words', async ({ page, request }) => {
    const file = await (await caller(request, 'globex', 'admin'))('GET', '/options/file') as { sections: Record<string, object> };
    const sections = { ...file.sections, MDM_CMP_PTN: {
      columns: { value: [{ name: 'taxId', width: 160, hidden: false }, { name: 'code', width: null, hidden: false }, { name: 'email', width: null, hidden: true }], locked: true },
      'label.taxId': { value: { en: 'VAT number', vi: 'Mã số thuế GTGT' } },
    } };
    await open(page, 'admin', 'ADM_SYS_OPT');
    await expect(page.getByTestId('action-load-file')).toBeVisible();
    await page.getByTestId('option-file').setInputFiles({ name: 'changed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...file, sections })) });
    const differences = page.getByRole('dialog').getByTestId('differences');
    await expect(differences).toContainText(/Tax ID \(160\), Code, .*Email \(hidden\).*; users follow it/);
    await expect(differences).toContainText('English: VAT number; Tiếng Việt: Mã số thuế GTGT');
    await expect(differences).not.toContainText('{');
    await page.getByRole('dialog').getByTestId('action-cancel').click();
  });
});
