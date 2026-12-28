import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';
import { call, confirmSave, createDatabase, DB_HOST, DB_PASSWORD, open, panel, programCode, uniqueCode } from './session';

const PASSWORD = 'a long password';
const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');

/** Calls the backend as a user of a company. */
async function member(page: Page, tenant: string, loginId: string, password = PASSWORD) {
  const login = await page.request.post('/api/auth/login', { data: { tenant, loginId, password } });
  const headers = { authorization: `Bearer ${(await login.json()).data.accessToken}` };
  return async (method: 'GET' | 'POST', path: string, data?: object) => {
    const answer = await page.request.fetch(`/api${path}`, { method, headers: { ...headers, 'Idempotency-Key': randomUUID() }, data });
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return (await answer.json()).data;
  };
}

/** The link sets the first password. */
async function setPassword(page: Page, tenant: string, link: string) {
  const token = link.split(`#${tenant}.`)[1];
  expect((await page.request.post('/api/auth/password-link', { data: { tenant, token, password: PASSWORD } })).status()).toBe(204);
}

async function signIn(page: Page, tenant: string, loginId: string) {
  await page.goto('/login');
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('Login ID').fill(loginId);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('[data-ready=true]').first().waitFor();
}

test('menu AC-17, AC-22, AC-23, AC-25 the buttons of an added program are given to starting roles and to the roles of a company, and taken away', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.SYSTEM_DB_CONTAINER, 'the mock has no companies to sign in to');
  test.slow();
  const code = programCode();
  const thing = `visit-${code.slice(-3).toLowerCase()}`;
  const [read, write] = [{ code: `${thing}:read`, name: 'Open' }, { code: `${thing}:write`, name: 'Plan visits' }];
  await open(page, '/system/en/programs');
  await call(page, 'post', '/programs', { code, name: 'Visits', controls: [read, write] });
  // menu AC-27: nobody sees it before the standard menu shows it.
  await call(page, 'put', `/menu/PROGRAM/${code}`, { version: null, hidden: false });

  // A starting role, on the screen.
  await page.goto('/system/en/starting-roles?open=VIEWER');
  await panel(page).getByTestId('action-edit').click();
  await panel(page).getByTestId(`right-${write.code}`).click();
  await expect(panel(page).getByTestId(`right-${read.code}`)).toBeChecked();
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('Saved.', { exact: true })).toBeVisible();

  // A company that is activated later, with a package that has the program.
  const tenant = uniqueCode('t');
  const database = `cargopilot_${tenant}`;
  createDatabase(database);
  const pack = await call(page, 'post', '/packages', { code: tenant.toUpperCase(), name: 'With visits', maxUsers: 5, programs: ['MDM_CMP_PTN', code] });
  await call(page, 'post', '/tenants', {
    code: tenant, name: 'Initech', customerCode: 'DEMO', country: 'CA', currency: 'CAD', timeZone: 'America/Toronto', language: 'en',
    packageCode: pack.code, startsOn: '2026-01-01', endsOn: null,
    connection: { host: DB_HOST, port: 5432, databaseName: database, username: database, password: DB_PASSWORD, poolSize: 5 },
  });
  await call(page, 'post', `/tenants/${tenant}/activate`);
  const { link } = await call(page, 'post', `/tenants/${tenant}/first-administrator`, { loginId: 'anna', displayName: 'Anna', email: 'anna@example.com' });
  await setPassword(page, tenant, link);

  const company = await (await browser.newContext({ baseURL })).newPage();
  await signIn(company, tenant, 'anna');
  await company.getByTestId('area-MDM').click();
  await expect(company.getByTestId(`menu-${code}`)).toHaveText(/Visits/);
  await company.keyboard.press('Escape');
  const anna = await member(company, tenant, 'anna');
  const roles: { id: number; code: string }[] = await anna('GET', '/roles');
  await company.goto(`/u/0/en/ADM_ORG_ROL_${roles.find((role) => role.code === 'VIEWER')!.id}`);
  await expect(shown(company).getByTestId(`right-${write.code}`)).toBeChecked();

  // A role of the company, on its own screen.
  await company.goto('/u/0/en/ADM_ORG_ROL_new');
  await shown(company).getByTestId('field-code').fill('VISITOR');
  await shown(company).getByTestId('field-name').fill('Visitor');
  await expect(shown(company).getByText('Plan visits')).toBeVisible();
  await shown(company).getByTestId(`right-${write.code}`).click();
  await expect(shown(company).getByTestId(`right-${read.code}`)).toBeChecked();
  await shown(company).getByTestId('action-submit').click();
  await confirmSave(company);
  await expect(company).toHaveURL(/roles\/\d+$/);
  const [office] = await anna('GET', '/offices');
  const bob = await anna('POST', '/users', { loginId: 'bob', displayName: 'Bob', email: 'bob@example.com', office: office.code, roles: ['VISITOR'], language: 'en' });
  await setPassword(page, tenant, bob.link);
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await signIn(visitor, tenant, 'bob');
  await visitor.getByTestId('area-MDM').click();
  await expect(visitor.getByTestId('menu-MDM_CMP_PTN')).toHaveCount(0);
  await visitor.getByTestId(`menu-${code}`).click();
  // menu AC-36: with a code that this version has no page for, it is answered with 404.
  await expect(shown(visitor).getByTestId('screen-missing')).toContainText('404');
  /** The code that everyone sees, of the added program and of the offices, whose page it borrows. */
  const setCodes = async (own: string, offices: string) => {
    const all: { code: string; version: number }[] = await call(page, 'get', '/programs');
    const changed = Object.entries({ [code]: own, ADM_ORG_OFC: offices }).map(([one, newCode]) => ({ code: one, newCode, version: all.find((program) => program.code === one)!.version }));
    await call(page, 'post', '/programs/changes', { added: [], changed });
  };
  const address = `/u/0/en/${code}`;
  expect((await company.goto(address))!.status()).toBe(404);
  await expect(shown(company).getByTestId('screen-missing')).toBeVisible();
  await setCodes('ADM_ORG_OFC', `${code}_099`);
  expect((await company.goto(address))!.status()).toBe(200);
  await expect(shown(company).getByRole('grid')).toBeVisible();

  // menu AC-37: the address shows the url, also when the program is opened by its code.
  const setUrl = async (url: string) => {
    const { version } = (await call(page, 'get', '/programs')).find((one: { code: string }) => one.code === code);
    await call(page, 'put', `/programs/${code}`, { version, url });
  };
  const url = code.toLowerCase().replaceAll('_', '-');
  await setUrl(url);
  await company.goto(`${address}?page=1`);
  await expect(company).toHaveURL(`/u/0/en/${url}?page=1`);
  await expect(shown(company).getByRole('grid')).toBeVisible();
  await setUrl(`${url}/list`);
  expect((await company.goto(`/u/0/en/${url}`))!.status()).toBe(404);
  await expect(company.getByTestId('screen-missing').filter({ visible: true })).toHaveCount(1);
  expect((await company.goto(`/u/0/en/${url}/list`))!.status()).toBe(200);
  await expect(shown(company).getByRole('grid')).toBeVisible();
  await setUrl('');
  // Without a url the address has the code that is shown.
  await company.goto(address);
  await expect(company).toHaveURL('/u/0/en/ADM_ORG_OFC');
  await expect(shown(company).getByRole('grid')).toBeVisible();
  await setCodes(code, 'ADM_ORG_OFC');
  expect((await company.goto(address))!.status()).toBe(404);
  await company.goto(`/u/0/en/ADM_ORG_ROL_${roles.find((role) => role.code === 'VIEWER')!.id}`);
  const asBob = await member(visitor, tenant, 'bob');
  expect((await asBob('GET', '/context')).permissions).toEqual(expect.arrayContaining([read.code, write.code]));

  // Another company, whose package does not have it.
  const acme = await member(page, 'acme', 'admin', 'cargopilot');
  expect((await acme('GET', '/context')).programs.map((program: { code: string }) => program.code)).not.toContain(code);
  const [other] = await acme('GET', '/roles');
  expect((await acme('GET', `/roles/${other.id}/controls`)).controls.map((control: { code: string }) => control.code)).not.toContain(write.code);

  // Taken from the program, it is gone for everybody.
  const { version } = (await call(page, 'get', '/programs')).find((one: { code: string }) => one.code === code);
  await call(page, 'put', `/programs/${code}`, { version, controls: [read] });
  expect((await asBob('GET', '/context')).permissions).not.toContain(write.code);
  await company.reload();
  await expect(shown(company).getByTestId(`right-${read.code}`)).toBeChecked();
  await expect(shown(company).getByTestId(`right-${write.code}`)).toHaveCount(0);
  await page.goto('/system/en/starting-roles?open=VIEWER');
  await expect(panel(page).getByTestId(`right-${read.code}`)).toBeChecked();
  await expect(panel(page).getByTestId(`right-${write.code}`)).toHaveCount(0);

  await call(page, 'put', `/packages/${pack.id}`, { name: pack.name, maxUsers: 5, programs: ['MDM_CMP_PTN'], version: pack.version });
  await call(page, 'delete', `/programs/${code}`);
});
