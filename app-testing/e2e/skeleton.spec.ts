import { expect, test } from '@playwright/test';
import { choose, confirmSave, openRow, openScreen, panel, signIn } from './session';

const uniqueCode = () => `E2E-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

test('an unknown visitor signs in and lands on the page they asked for', async ({ page }) => {
  await page.goto('/MDM_CMP_PTN');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await signIn(page, 'acme', 'admin', 'wrong');
  await expect(page.getByRole('alert').filter({ hasText: 'wrong' })).toBeVisible();
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0/en/partners');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
});

test('the server renders the screen with its data', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('heading', { name: 'Hello, Vera Viewer' })).toBeVisible();
  // The cookie is scoped to the account's path, so send it by hand: this is the raw HTML, no script has run.
  const cookie = (await page.context().cookies(new URL('/u/0', page.url()).href)).map((c) => `${c.name}=${c.value}`).join('; ');
  const html = await (await page.request.get('/u/0/en/MDM_CMP_PTN?q=blue', { headers: { cookie } })).text();
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
  expect(markup).toContain('Trade partners');
  // The first HTML is already searched. The rows are in its data, and the grid draws them in the browser (ADR 0012).
  expect(markup).toMatch(/<input[^>]*value="blue"/);
  expect(html).toContain('Blue Ocean Garments');
  expect(html).not.toContain('SEED');
  await expect(async () => expect((await page.request.get('/u/0/en/nothing-here', { headers: { cookie } })).status()).toBe(404)).toPass({ timeout: 5000 });
});

test('a new record stays beside its list, survives a reload, and unsaved text survives switching tabs', async ({ page }) => {
  const code = uniqueCode();
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Required').first()).toBeVisible();
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('Half typed');

  await page.getByRole('tab', { name: 'Home' }).click();
  await expect(page.getByLabel('Name')).toBeHidden();
  await page.getByRole('tab', { name: 'Trade partners' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');

  await page.getByRole('button', { name: 'Save' }).click();
  await confirmSave(page);
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await expect(page).toHaveURL(/\/u\/0\/en\/partners\?open=\d+$/);
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
  await page.reload();
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
  await expect(panel(page)).toContainText('Half typed');
  // The list goes on beside it, and Back closes it again.
  await page.getByRole('searchbox').fill('blue');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.locator('.gn-pane-center [data-row-id]').filter({ visible: true })).toHaveCount(1);
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
  await panel(page).getByTestId('action-close-panel').click();
  await expect(page).toHaveURL('/u/0/en/partners?q=blue');
  await expect(panel(page)).toHaveCount(0);
  await page.goBack();
  await expect(panel(page).getByRole('heading', { name: code })).toBeVisible();
});

test('a read-only user cannot write', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  await openRow(page, 'BLUEOCEAN');
  await expect(panel(page).getByRole('heading', { name: 'BLUEOCEAN' })).toBeVisible();
  await expect(page.getByTestId('action-edit')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
});

test('two companies in one browser stay apart, and signing out ends both', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0/en');
  await page.goto('/login?add=1&redirect=/MDM_CMP_PTN');
  await signIn(page, 'globex', 'admin');
  await expect(page).toHaveURL('/u/1/en/partners');
  await expect(page.getByText('Blue Ocean Garments (cargopilot_globex)')).toBeVisible();

  const other = await context.newPage();
  await other.goto('/u/0/en/MDM_CMP_PTN');
  await expect(other.getByText('Blue Ocean Garments (cargopilot_acme)')).toBeVisible();

  await other.getByRole('button', { name: 'Administrator · acme' }).click();
  await expect(other.getByRole('menuitem', { name: /globex \/ admin/ })).toBeVisible();
  await other.getByRole('menuitem', { name: 'Sign out of all accounts' }).click();
  await expect(other.getByText('globex / admin · Signed out')).toBeVisible();
  await page.goto('/u/1/en/MDM_CMP_PTN');
  await expect(page).toHaveURL(/\/login/);
});

test('an expired access token is renewed without the user noticing', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'acc');
  await expect(page.getByRole('heading', { name: /Hello/ })).toBeVisible();
  await context.clearCookies({ name: 'cp_access_0' });
  await page.goto('/u/0/en/MDM_CMP_PTN');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
});

test('the interface and the menu follow the chosen language', async ({ page }) => {
  await page.goto('/login');
  await choose(page, page.getByLabel('Language'), 'Tiếng Việt');
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  await page.getByLabel('Công ty').fill('acme');
  await page.getByLabel('Tên đăng nhập').fill('viewer');
  await page.getByLabel('Mật khẩu').fill('cargopilot');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  // As in signIn: a click before the page has its scripts does nothing.
  await page.locator('[data-ready=true]').first().waitFor();
  await page.getByRole('button', { name: 'Dữ liệu gốc' }).click();
  await expect(page.getByRole('link', { name: 'Đối tác' })).toBeVisible();
});

test('the language in the address wins over the remembered one', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/vi/MDM_CMP_PTN?q=blue');
  await signIn(page, 'acme', 'viewer');
  // The cookie still says English; the address says Vietnamese.
  await expect(page).toHaveURL('/u/0/vi/partners?q=blue');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('tab', { name: 'Đối tác' })).toBeVisible();
  const asked = page.waitForRequest((r) => r.url().includes('/api/partners?q=ocean'));
  await page.getByRole('searchbox').fill('ocean');
  await page.getByRole('searchbox').press('Enter');
  expect((await asked).headers()['accept-language']).toBe('vi');

  await openRow(page, 'BLUEOCEAN');
  await expect(panel(page)).toBeVisible();
  await page.getByTestId('account-menu').click();
  await page.getByRole('menuitem', { name: 'Ngôn ngữ' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/u\/0\/en\/partners\?q=ocean&open=\d+$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await panel(page).getByTestId('action-close-panel').click();
  await expect(page).toHaveURL('/u/0/en/partners?q=ocean');
});

test('a language chosen while signing in is the one of the page that follows', async ({ page }) => {
  await page.goto('/u/0/en/MDM_CMP_PTN?q=blue');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await choose(page, page.getByLabel('Language'), 'Tiếng Việt');
  await page.getByLabel('Công ty').fill('acme');
  await page.getByLabel('Tên đăng nhập').fill('viewer');
  await page.getByLabel('Mật khẩu').fill('cargopilot');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/u/0/vi/partners?q=blue');
});

test('an address without account or language is completed and keeps its search', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page).toHaveURL('/u/0/en');
  const complete: [string, string][] = [
    ['/', '/u/0/en'],
    ['/u/0', '/u/0/en'],
    ['/MDM_CMP_PTN?q=blue&page=1', '/u/0/en/partners?q=blue&page=1'],
    ['/vi/MDM_CMP_PTN?q=blue', '/u/0/vi/partners?q=blue'],
    ['/u/0/ADM_ORG_ROL_new?a=1', '/u/0/en/ADM_ORG_ROL_new?a=1'],
  ];
  for (const [from, to] of complete) {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  }
});

test('signing in never leads to another site', async ({ page, baseURL }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page).toHaveURL('/u/0/en');
  for (const target of ['https://example.com/x', '//example.com', '/\\example.com', '/\t/example.com', '//', '/u/0//example.com', 'javascript:alert(1)']) {
    await page.goto(`/login?redirect=${encodeURIComponent(target)}`);
    await page.getByRole('button', { name: 'Vera Viewer' }).click();
    await page.waitForURL(/\/u\/0\/en/);
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  }
});

test('a list keeps its search in the address, in one tab, through reload, Back and switching tabs', async ({ page }) => {
  await page.goto('/login?redirect=/MDM_CMP_PTN');
  await signIn(page, 'acme', 'viewer');
  const box = page.getByRole('searchbox');
  const search = async (text: string) => {
    await box.fill(text);
    await box.press('Enter');
  };
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await search('seed');
  await expect(page).toHaveURL('/u/0/en/partners?q=seed');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL('/u/0/en/partners?q=seed&page=2');
  await expect(page.getByRole('button', { name: 'Previous' })).toBeEnabled();
  await search('blue');
  await expect(page).toHaveURL('/u/0/en/partners?q=blue');
  await expect(page.locator('.gn-pane-center [data-row-id]').filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('tab')).toHaveCount(1);

  await page.goBack();
  await expect(page).toHaveURL('/u/0/en/partners?q=seed&page=2');
  await expect(box).toHaveValue('seed');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeHidden();
  await page.goForward();
  await expect(box).toHaveValue('blue');
  await page.reload();
  await expect(box).toHaveValue('blue');
  await expect(page.locator('.gn-pane-center [data-row-id]').filter({ visible: true })).toHaveCount(1);

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/u/0/en');
  await page.reload();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await page.getByRole('tab', { name: 'Trade partners' }).click();
  await expect(page).toHaveURL('/u/0/en/partners?q=blue');
  await expect(box).toHaveValue('blue');
  await page.getByRole('link', { name: 'Home' }).click();
  await openScreen(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL('/u/0/en/partners?q=blue');
  await expect(page.getByRole('tab')).toHaveCount(2);
});

test('an invalid search is ignored', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent(`/MDM_CMP_PTN?page=abc&q=${'x'.repeat(101)}`)}`);
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('a page that is open goes on when its url is given to another program', async ({ page }) => {
  await page.goto('/login?redirect=/partners');
  await signIn(page, 'acme', 'admin');
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  // The administrator of the system lets the two change places. A refused call makes the page ask again what the user may open.
  await page.route(/\/api\/context$/, async (route) => {
    const answer = await route.fetch();
    const body = await answer.json();
    const swapped: Record<string, string> = { partners: 'locations', locations: 'partners' };
    for (const program of body.data.programs) program.url = swapped[program.url] ?? program.url;
    await route.fulfill({ response: answer, json: body });
  });
  await page.route(/\/api\/.*[?&]q=refused/, (route) => route.fulfill({ status: 403, json: { status: 403, code: 'forbidden', message: 'x', detail: 'x', fields: [] } }));
  await page.getByRole('searchbox').fill('refused');
  await page.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL('/u/0/en/locations?q=refused');
  await expect(page.getByRole('tab')).toHaveCount(1);
  await expect(page.getByTestId('tab-MDM_CMP_PTN')).toHaveAttribute('aria-selected', 'true');
});

test('the menu works again after an unknown address', async ({ page }) => {
  await page.goto('/login?redirect=/NOTHING_5');
  await signIn(page, 'acme', 'viewer');
  const missing = page.getByText('This page does not exist.').filter({ visible: true });
  await expect(missing).toBeVisible();
  await openScreen(page, 'MDM_CMP_PTN');
  await expect(page).toHaveURL('/u/0/en/partners');
  await expect(missing).toBeHidden();
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
  await page.goBack();
  await expect(missing).toBeVisible();
  await page.goForward();
  await expect(missing).toBeHidden();
  await expect(page.getByRole('gridcell', { name: 'BLUEOCEAN', exact: true })).toBeVisible();
});

test('what is typed before the page has its scripts is kept', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/*.js*', async (route) => { await held; await route.continue(); });
  await page.goto('/login', { waitUntil: 'commit' });
  await page.getByTestId('field-tenant').fill('typed-early');
  release();
  await expect(page.getByTestId('action-submit')).toBeEnabled();
  await page.getByTestId('field-password').fill('later');
  await expect(page.getByTestId('field-tenant')).toHaveValue('typed-early');
});
