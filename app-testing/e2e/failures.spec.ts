import { request } from 'node:http';
import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { HAS_LOG, linesWith, lineWith, newTrace } from '../web-log';
import { closePanel, confirmSave, openScreen, panel, signIn } from './session';

test('409: a record that somebody else saved first is loaded again, after a question', async ({ page, context }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill(`E2E-${Date.now().toString(36)}`);
  await page.getByLabel('Name').fill('First');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page).toHaveURL(/partners\?open=\d+$/);
  await page.getByTestId('action-edit').click();

  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByTestId('action-edit').click();
  await other.getByLabel('Name').fill('By somebody else');
  await other.getByTestId('action-submit').click();
  await confirmSave(other);
  await expect(other.getByText('Saved.', { exact: true })).toBeVisible();

  await page.getByLabel('Name').fill('Mine');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByTestId('status-code')).toHaveText('409');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-cancel').click();
  await expect(page.getByLabel('Name')).toHaveValue('Mine');
  await page.getByTestId('action-reload').click();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByLabel('Name')).toHaveValue('By somebody else');

  await page.getByLabel('Name').fill('Mine again');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
});

test('404: a record that does not exist says so in its panel, with a way home', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=99999999')}`);
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByTestId('record-missing')).toBeVisible();
  await expect(page.getByTestId('status-code')).toHaveText('404');
  await page.getByTestId('action-home').click();
  await expect(page).toHaveURL('/u/0/en');
});

test('401: when the session ends, the sign-in page says why and leads back', async ({ page, context }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await context.clearCookies({ name: 'cp_access_0' });
  await page.evaluate(() => {
    const key = 'cargo-pilot.accounts';
    const accounts = JSON.parse(localStorage.getItem(key)!) as object[];
    localStorage.setItem(key, JSON.stringify(accounts.map((account) => ({ ...account, refreshToken: 'over' }))));
  });
  await page.getByRole('searchbox').fill('blue');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByText('Your session has ended')).toBeVisible();
  await expect(page.getByTestId('status-code')).toHaveText('401');
  await page.getByTestId('account-acme-viewer').click();
  await page.getByLabel('Password').fill('cargopilot');
  await page.getByTestId('action-submit').click();
  await expect(page).toHaveURL(/\/u\/0\/en\/partners/);
});

/** The session is over: the access token is gone, and the refresh token is refused. */
async function endSession(page: Page, context: BrowserContext) {
  await context.clearCookies({ name: 'cp_access_0' });
  await page.evaluate(() => {
    const key = 'cargo-pilot.accounts';
    const accounts = JSON.parse(localStorage.getItem(key)!) as object[];
    localStorage.setItem(key, JSON.stringify(accounts.map((account) => ({ ...account, refreshToken: 'over' }))));
  });
}

test('401: with something typed, the user signs in on top of the page, and the save goes on', async ({ page, context }) => {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('Typed before the end');
  await endSession(page, context);
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  const asked = page.getByTestId('session-ended');
  await expect(asked).toBeVisible();
  // Nobody is signed in, so Escape must not bring the page back.
  await page.keyboard.press('Escape');
  await expect(asked).toBeVisible();
  await asked.getByLabel('Password').fill('not the password');
  await asked.getByTestId('action-submit').click();
  await expect(asked.getByRole('alert')).toBeVisible();
  await asked.getByLabel('Password').fill('cargopilot');
  await asked.getByTestId('action-submit').click();
  await expect(asked).toBeHidden();
  await expect(page).toHaveURL(/partners\?open=\d+$/);
  await expect(panel(page).getByRole('definition').filter({ hasText: 'Typed before the end' })).toBeVisible();
});

test('401: whoever would rather leave gets the sign-in page', async ({ page, context }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Name').fill('Not worth it');
  await endSession(page, context);
  await page.getByRole('searchbox').first().fill('blue');
  await page.getByRole('searchbox').first().press('Enter');
  await page.getByTestId('session-ended').getByTestId('action-leave').click();
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await expect(page.getByText('Your session has ended')).toBeVisible();
});

const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');
const partnerList = /\/api\/partners\?/;
/** No row can be drawn from this, so the screen throws. Nothing in the application makes a tab crash on purpose. */
const BROKEN = { json: { data: [null], meta: { page: 0, size: 50, total: 1 } } };
const refusal = (status: number, code: string, message: string) => ({ json: { status, code, message, detail: '', fields: [] }, status });

test('errors AC-1: a tab that crashes leaves the text in the other, and opens again', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/ADM_ORG_OFC?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await panel(page).getByLabel('Name').fill('Do not lose me');
  await page.route(partnerList, (route) => route.fulfill(BROKEN));
  await openScreen(page, 'MDM_CMP_PTN');
  await expect(page.getByTestId('screen-crashed')).toBeVisible();
  await expect(page.getByTestId('account-menu')).toBeVisible();
  await page.getByTestId('tab-ADM_ORG_OFC').click();
  await expect(panel(page).getByLabel('Name')).toHaveValue('Do not lose me');

  await page.getByTestId('tab-MDM_CMP_PTN').click();
  await page.unroute(partnerList);
  await page.getByTestId('action-open-again').click();
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await page.getByTestId('tab-ADM_ORG_OFC').click();
  await expect(panel(page).getByLabel('Name')).toHaveValue('Do not lose me');
});

test('errors AC-2: a list without a backend offers to try again, which works once it is back', async ({ page }) => {
  // A call without an answer is made three times before the page says so.
  test.slow();
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await page.route(partnerList, (route) => route.abort());
  await openScreen(page, 'MDM_CMP_PTN');
  const failed = shown(page).getByTestId('read-failed');
  await expect(failed).toContainText('No connection to the server', { timeout: 20_000 });
  await page.unroute(partnerList);
  const trace = newTrace();
  await page.route(partnerList, (route) => route.fulfill({ ...refusal(502, 'unavailable', 'x'), headers: { 'x-trace-id': trace } }));
  await failed.getByTestId('action-retry').click();
  await expect(failed.getByTestId('status-code')).toHaveText('502');
  await expect(failed.getByRole('textbox')).toHaveValue(trace);
  await page.unroute(partnerList);
  await failed.getByTestId('action-retry').click();
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await expect(failed).toHaveCount(0);
});

test('errors AC-2: rows that are shown stay when they cannot be loaded again', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  const row = page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true });
  await expect(row).toBeVisible();
  await page.getByLabel('Code').fill(`E2E-${Date.now().toString(36)}`);
  await page.getByLabel('Name').fill('Saved while the list fails');
  await page.route(partnerList, (route) => route.fulfill(refusal(503, 'unavailable', 'Not now.')));
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByText('This could not be loaded again. You see what was loaded before.')).toBeVisible();
  await expect(row).toBeVisible();
  await page.unroute(partnerList);
  await closePanel(page);
  await page.getByTestId('action-retry').click();
  await expect(page.getByTestId('action-retry')).toHaveCount(0);
});

for (const [code, records] of [['ADM_ORG_OFC', 'offices'], ['ADM_ORG_USR', 'users']] as const) {
  test(`409: somebody else saved one of the ${records} first`, async ({ page }) => {
    await page.goto(`/login?redirect=${encodeURIComponent(`/${code}?open=1`)}`);
    await signIn(page, 'acme', 'admin');
    await page.route(`**/api/${records}/1`, (route) => (route.request().method() === 'PUT' ? route.fulfill(refusal(409, 'staleVersion', 'Somebody was faster.')) : route.fallback()));
    await panel(page).getByTestId('action-edit').click();
    const name = panel(page).getByTestId(code === 'ADM_ORG_OFC' ? 'field-name' : 'field-displayName');
    const before = await name.inputValue();
    await name.fill('Mine');
    // The first user may have none, which the form asks for.
    if (records === 'users') await panel(page).getByLabel('Email').fill('mine@acme.example');
    await panel(page).getByTestId('action-submit').click();
    await confirmSave(page);
    await expect(panel(page).getByTestId('status-code')).toHaveText('409');
    await panel(page).getByTestId('action-reload').click();
    await page.getByTestId('action-confirm').click();
    await expect(name).toHaveValue(before);
    await expect(panel(page).getByTestId('action-reload')).toHaveCount(0);
  });
}

test('errors AC-3: a save refused with 500 leaves what was typed, and names the trace id', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill('E2E-500');
  await page.getByLabel('Name').fill('Typed with care');
  const trace = newTrace();
  await page.route('**/api/partners', (route) => route.fulfill({ ...refusal(500, 'unexpected', 'Something went wrong.'), headers: { 'x-trace-id': trace } }));
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByTestId('status-code')).toHaveText('500');
  await expect(panel(page).getByTestId('trace-id')).toContainText(trace);
  await expect(page.getByLabel('Code')).toHaveValue('E2E-500');
  await expect(page.getByLabel('Name')).toHaveValue('Typed with care');
});

/** The backend saves, and its answer is lost on the way: the first time only. */
async function loseTheFirstAnswer(page: Page, address: string) {
  const keys: (string | undefined)[] = [];
  await page.route(address, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length > 1) return route.fallback();
    await route.fetch();
    await route.abort();
  });
  return keys;
}

test('a save whose answer was lost is sent again and makes one record', async ({ page }) => {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('Saved once');
  const keys = await loseTheFirstAnswer(page, '**/api/partners');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(page.getByLabel('Name')).toHaveValue('Saved once');
  await expect.poll(() => keys.length).toBe(1);
  await expect(page.getByTestId('action-submit')).toBeEnabled();
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  // Without the key the code would be in use: by the record of the first press.
  await expect(page).toHaveURL(/partners\?open=\d+$/);
  expect(keys[1]).toBe(keys[0]);
});

test('a form that was changed after a lost answer says that the earlier save went through', async ({ page }) => {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  await page.goto(`/login?redirect=${encodeURIComponent('/MDM_CMP_PTN?open=new')}`);
  await signIn(page, 'acme', 'admin');
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('First words');
  const keys = await loseTheFirstAnswer(page, '**/api/partners');
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect.poll(() => keys.length).toBe(1);
  await expect(page.getByTestId('action-submit')).toBeEnabled();
  await page.getByLabel('Code').fill(`${code}B`);
  await page.getByTestId('action-submit').click();
  await confirmSave(page);
  await expect(panel(page).getByText('An earlier save went through after all')).toBeVisible();
});

test('errors AC-4: neither the report nor the log holds a password, or a login that nobody confirmed', async ({ page }) => {
  const [password, login] = [`pw-${newTrace()}`, `who-${newTrace()}`];
  await page.goto('/login');
  await page.getByLabel('Company').fill('nobody-has-this');
  await page.getByLabel('Login ID').fill(login);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /\S/ }).first()).toBeVisible();
  // The worst case: the text stands in the message, in the name of a function and in the search of the address.
  await page.evaluate((secret) => { history.replaceState(null, '', `?q=${secret}`); }, password);
  const [report] = await Promise.all([
    page.waitForRequest('**/api/web-errors'),
    page.evaluate((secret) => {
      setTimeout(() => {
        const error = new TypeError(`${secret} is not a function\n    at ${secret} (http://x/_next/static/${secret}.js:1:1)`);
        error.stack = `${error.stack}\n    at ${secret} (http://x/${secret}:1:1)`;
        throw error;
      });
    }, password),
  ]);
  await expect(page.getByTestId('unexpected-error')).toBeVisible();
  expect((await report.response())!.status()).toBe(204);
  const sent = report.postData()!;
  expect(sent).toContain('* is not a function');
  expect(sent).toContain('action-submit');
  for (const secret of [password, login, 'nobody-has-this']) expect(sent).not.toContain(secret);
  expect(await report.headerValue('cookie')).toBeNull();
  if (HAS_LOG) for (const secret of [password, login]) expect(linesWith(secret)).toEqual([]);
});

test('errors AC-5: a crash is one line of the log, with the screen, the last actions and the trace id', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  const trace = newTrace();
  await page.route(partnerList, (route) => route.fulfill({ ...refusal(500, 'unexpected', 'x'), headers: { 'x-trace-id': trace } }));
  await openScreen(page, 'MDM_CMP_PTN');
  await expect(page.getByTestId('read-failed')).toBeVisible();
  await page.unroute(partnerList);
  await page.route(partnerList, (route) => route.fulfill(BROKEN));
  const [report] = await Promise.all([page.waitForRequest('**/api/web-errors'), page.getByTestId('action-retry').click()]);
  await expect(page.getByTestId('screen-crashed')).toBeVisible();
  expect((await report.response())!.status()).toBe(204);
  expect(report.postDataJSON()).toMatchObject({ screen: 'MDM_CMP_PTN', address: '/u/0/en/partners', tenant: 'acme', user: 'viewer', traceId: trace });
  test.skip(!HAS_LOG, 'WEB_LOG or WEB_CONTAINER says where the log is');
  const line = await lineWith(trace);
  expect(line).toMatchObject({ screen: 'MDM_CMP_PTN', tenant: 'acme', user: 'viewer', claimed: true, log: { level: 'WARN', logger: 'browser' } });
  expect(line.actions.map((action) => action.replace(/^\d+s ago /, ''))).toEqual(expect.arrayContaining([
    'open MDM_CMP_PTN', 'call GET /api/partners 500', 'press action-retry', 'call GET /api/partners 200',
  ]));
});

test('errors AC-5: a screen that crashes in the first drawing of a page is reported with the user and what was opened', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  // The rows come with the page, so they are broken in its HTML.
  await page.route(/\/u\/0\/en\/partners$/, async (route) => {
    const answer = await route.fetch();
    const html = await answer.text();
    const broken = html.replace(/\\"data\\":\[\{(?=[^\]]*BLUEOCEAN)/, '\\"data\\":[null,{');
    expect(broken).not.toBe(html);
    await route.fulfill({ response: answer, body: broken });
  });
  const [report] = await Promise.all([page.waitForRequest('**/api/web-errors'), page.reload()]);
  await expect(page.getByTestId('screen-crashed')).toBeVisible();
  const sent = report.postDataJSON();
  expect(sent).toMatchObject({ screen: 'MDM_CMP_PTN', tenant: 'acme', user: 'viewer' });
  expect(sent.actions).toContainEqual(expect.objectContaining({ kind: 'open', of: 'MDM_CMP_PTN' }));
});

test('errors AC-2: a backend that is down when the access token has run out is no missing connection', async ({ page, context }) => {
  await page.goto('/login?redirect=/HOME');
  await signIn(page, 'acme', 'viewer');
  await context.clearCookies({ name: 'cp_access_0' });
  const trace = newTrace();
  await page.route('**/api/auth/refresh', (route) => route.fulfill({ ...refusal(502, 'unavailable', 'x'), headers: { 'x-trace-id': trace } }));
  await openScreen(page, 'MDM_CMP_PTN');
  const failed = shown(page).getByTestId('read-failed');
  await expect(failed.getByTestId('status-code')).toHaveText('502');
  await expect(failed.getByRole('textbox')).toHaveValue(trace);
  await page.unroute('**/api/auth/refresh');
  await failed.getByTestId('action-retry').click();
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
});

test('errors AC-3: signing in that fails on the server names the trace id', async ({ page }) => {
  const trace = newTrace();
  await page.route('**/api/auth/login', (route) => route.fulfill({ ...refusal(500, 'unexpected', 'Something went wrong.'), headers: { 'x-trace-id': trace } }));
  await page.goto('/login');
  await page.getByLabel('Company').fill('acme');
  await page.getByLabel('Login ID').fill('viewer');
  await page.getByLabel('Password').fill('cargopilot');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('trace-id')).toContainText(trace);
  await expect(page.getByLabel('Login ID')).toHaveValue('viewer');
});

test('errors AC-3: an option that is refused with 500 names the trace id', async ({ page }) => {
  await page.goto('/login?redirect=/ADM_SYS_OPT');
  await signIn(page, 'acme', 'admin');
  const trace = newTrace();
  await page.route('**/api/options/**', (route) => (route.request().method() === 'PUT' ? route.fulfill({ ...refusal(500, 'unexpected', 'x'), headers: { 'x-trace-id': trace } }) : route.fallback()));
  await page.getByTestId('option-page-size-block:list').click();
  await page.getByRole('option', { name: '20', exact: true }).click();
  await expect(page.getByTestId('trace-id')).toContainText(trace);
});

test.describe('the address of the reports', () => {
  const report = (browser: string, changes = {}) => ({
    place: 'tab', name: 'TypeError', message: 'x is not a function', stack: ['at x (http://h/_next/static/chunks/a.js:1:2)'], address: '/u/0/en/partners',
    version: '1', actions: [], browser, ...changes,
  });
  const ours = { 'sec-fetch-site': 'same-origin' };

  test('refuses other sites, other forms and what is too long', async ({ request }) => {
    const send = async (body: object, headers: Record<string, string> = ours, type = 'application/json') =>
      (await request.post('/api/web-errors', { data: Buffer.from(JSON.stringify(body)), headers: { 'content-type': type, ...headers } })).status();
    const good = report(newTrace());
    expect(await send(good, {})).toBe(403);
    expect(await send(good, { 'sec-fetch-site': 'cross-site' })).toBe(403);
    expect(await send(good, { origin: 'http://elsewhere.example' })).toBe(403);
    expect(await send(good, ours, 'text/plain')).toBe(415);
    expect(await send({ place: 'tab' })).toBe(400);
    expect(await send({ ...good, actions: [{ kind: 'typed', of: 'x', ago: 1 }] })).toBe(400);
    expect(await send({ ...good, message: 'x'.repeat(17 * 1024) })).toBe(413);
    expect(await send(good)).toBe(204);
  });

  test('gives up on a report that does not end, also when what came is complete', async ({ baseURL }) => {
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const call = request(new URL('/api/web-errors', baseURL), { method: 'POST', headers: { ...ours, 'content-type': 'application/json', 'transfer-encoding': 'chunked' } }, (answer) => {
        resolve(answer.statusCode);
        call.destroy();
      });
      call.on('error', reject);
      call.write(JSON.stringify(report(newTrace())));
    });
    expect(status).toBe(413);
  });

  test('takes ten a minute from one browser, and the same error once', async ({ request }) => {
    const browser = newTrace();
    const send = async (column: number) =>
      (await request.post('/api/web-errors', { headers: ours, data: report(browser, { stack: [`at x (http://h/_next/static/chunks/a.js:1:${column})`] }) })).status();
    expect(await send(1)).toBe(204);
    expect(await send(1)).toBe(429);
    for (let column = 2; column <= 10; column++) expect(await send(column)).toBe(204);
    expect(await send(11)).toBe(429);
  });

  test('writes one line that nobody can forge', async ({ request }) => {
    test.skip(!HAS_LOG, 'WEB_LOG or WEB_CONTAINER says where the log is');
    const [trace, secret] = [newTrace(), newTrace()];
    const forged = `\n{"m":"${secret}"}`;
    const answer = await request.post('/api/web-errors', { headers: ours, data: report(newTrace(), {
      traceId: trace, name: forged, message: forged, stack: [forged], screen: forged, address: forged, version: forged.slice(0, 40), tenant: forged, user: forged, digest: forged,
      actions: [{ kind: 'press', of: forged, ago: 1 }, { kind: 'open', of: forged, ago: 1 }, { kind: 'call', of: `GET /api/tenants/${secret}?q=${secret}`, status: 500, ago: 0 }],
      more: secret,
    }) });
    expect(answer.status()).toBe(204);
    expect(await lineWith(trace)).toMatchObject({ claimed: true, error: { type: 'Error', message: '(left out)' } });
    expect(linesWith(secret)).toEqual([]);
  });
});
