import { expect, type Page, test } from '@playwright/test';

async function signIn(page: Page, tenant: string, loginId: string, password = 'cargopilot') {
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('Login ID').fill(loginId);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

const uniqueCode = () => `E2E-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

test('an unknown visitor signs in and lands on the page they asked for', async ({ page }) => {
  await page.goto('/PARTNER');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await signIn(page, 'acme', 'admin', 'wrong');
  await expect(page.getByRole('alert').filter({ hasText: 'wrong' })).toBeVisible();
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0/en/PARTNER');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
});

test('the server renders the screen with its data', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('heading', { name: 'Hello, Vera Viewer' })).toBeVisible();
  // The cookie is scoped to the account's path, so send it by hand: this is the raw HTML, no script has run.
  const cookie = (await page.context().cookies(new URL('/u/0', page.url()).href)).map((c) => `${c.name}=${c.value}`).join('; ');
  const html = await (await page.request.get('/u/0/en/PARTNER?q=blue', { headers: { cookie } })).text();
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
  expect(markup).toContain('Blue Ocean Garments');
  expect(markup).toContain('Trade partners');
  // The first HTML is already searched: the box and the rows.
  expect(markup).toMatch(/<input[^>]*value="blue"/);
  expect(markup.match(/<tbody[^>]*>.*<\/tbody>/s)![0].match(/<tr/g)).toHaveLength(1);
  await expect(async () => expect((await page.request.get('/u/0/en/nothing-here', { headers: { cookie } })).status()).toBe(404)).toPass({ timeout: 5000 });
});

test('a new record keeps its tab, survives a reload, and unsaved text survives switching tabs', async ({ page }) => {
  const code = uniqueCode();
  await page.goto('/login');
  await signIn(page, 'acme', 'ops');
  await page.getByRole('link', { name: 'Trade partners' }).first().click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Required').first()).toBeVisible();
  await page.getByLabel('Code').fill(code);
  await page.getByLabel('Name').fill('Half typed');

  await page.getByRole('tab', { name: 'Trade partners' }).click();
  await expect(page.getByLabel('Name')).toBeHidden();
  await page.getByRole('tab', { name: 'New partner' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await expect(page).toHaveURL(/\/u\/0\/en\/PARTNER_\d+$/);
  await expect(page.getByRole('tab', { name: code })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab')).toHaveCount(3);
  await page.reload();
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
  await expect(page.getByRole('tab')).toHaveCount(3);
  await page.getByRole('button', { name: `Close ${code}` }).click();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await expect(page.getByRole('tab', { name: 'Trade partners' })).toHaveAttribute('aria-selected', 'true');
});

test('a read-only user cannot write', async ({ page }) => {
  await page.goto('/login?redirect=/PARTNER');
  await signIn(page, 'acme', 'viewer');
  await page.getByRole('link', { name: 'BLUEOCEAN' }).click();
  await expect(page.getByLabel('Name')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
});

test('two companies in one browser stay apart, and signing out ends both', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0/en');
  await page.goto('/login?add=1&redirect=/PARTNER');
  await signIn(page, 'globex', 'admin');
  await expect(page).toHaveURL('/u/1/en/PARTNER');
  await expect(page.getByText('Blue Ocean Garments (cargopilot_globex)')).toBeVisible();

  const other = await context.newPage();
  await other.goto('/u/0/en/PARTNER');
  await expect(other.getByText('Blue Ocean Garments (cargopilot_acme)')).toBeVisible();

  await other.getByRole('button', { name: 'Administrator · acme' }).click();
  await expect(other.getByRole('menuitem', { name: /globex \/ admin/ })).toBeVisible();
  await other.getByRole('menuitem', { name: 'Sign out of all accounts' }).click();
  await expect(other.getByText('globex / admin · Signed out')).toBeVisible();
  await page.goto('/u/1/en/PARTNER');
  await expect(page).toHaveURL(/\/login/);
});

test('an expired access token is renewed without the user noticing', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'acc');
  await expect(page.getByRole('heading', { name: /Hello/ })).toBeVisible();
  await context.clearCookies({ name: 'cp_access_0' });
  await page.goto('/u/0/en/PARTNER');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
});

test('the interface and the menu follow the chosen language', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Language').selectOption('vi');
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  await page.getByLabel('Công ty').fill('acme');
  await page.getByLabel('Tên đăng nhập').fill('viewer');
  await page.getByLabel('Mật khẩu').fill('cargopilot');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('link', { name: 'Đối tác' })).toBeVisible();
});

test('the language in the address wins over the remembered one', async ({ page }) => {
  await page.goto('/login?redirect=/u/0/vi/PARTNER?q=blue');
  await signIn(page, 'acme', 'viewer');
  // The cookie still says English; the address says Vietnamese.
  await expect(page).toHaveURL('/u/0/vi/PARTNER?q=blue');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('link', { name: 'Đối tác' })).toBeVisible();
  const asked = page.waitForRequest((r) => r.url().includes('/api/partners?q=ocean'));
  await page.getByRole('searchbox').fill('ocean');
  await page.getByRole('searchbox').press('Enter');
  expect((await asked).headers()['accept-language']).toBe('vi');

  await page.getByRole('link', { name: 'BLUEOCEAN' }).click();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await page.getByTestId('account-menu').click();
  await page.getByRole('menuitem', { name: 'Ngôn ngữ' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/u\/0\/en\/PARTNER_\d+$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('tab')).toHaveCount(2);
  await page.getByRole('tab', { name: 'Trade partners' }).click();
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=ocean');
});

test('a language chosen while signing in is the one of the page that follows', async ({ page }) => {
  await page.goto('/u/0/en/PARTNER?q=blue');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel('Language').selectOption('vi');
  await page.getByLabel('Công ty').fill('acme');
  await page.getByLabel('Tên đăng nhập').fill('viewer');
  await page.getByLabel('Mật khẩu').fill('cargopilot');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/u/0/vi/PARTNER?q=blue');
});

test('an address without account or language is completed and keeps its search', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page).toHaveURL('/u/0/en');
  const complete: [string, string][] = [
    ['/', '/u/0/en'],
    ['/u/0', '/u/0/en'],
    ['/PARTNER?q=blue&page=1', '/u/0/en/PARTNER?q=blue&page=1'],
    ['/vi/PARTNER?q=blue', '/u/0/vi/PARTNER?q=blue'],
    ['/u/0/PARTNER_new?a=1', '/u/0/en/PARTNER_new?a=1'],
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
  await page.goto('/login?redirect=/PARTNER');
  await signIn(page, 'acme', 'viewer');
  const box = page.getByRole('searchbox');
  const search = async (text: string) => {
    await box.fill(text);
    await box.press('Enter');
  };
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
  await search('seed');
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=seed');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=seed&page=2');
  await expect(page.getByRole('button', { name: 'Previous' })).toBeEnabled();
  await search('blue');
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=blue');
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('tab')).toHaveCount(1);

  await page.goBack();
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=seed&page=2');
  await expect(box).toHaveValue('seed');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeHidden();
  await page.goForward();
  await expect(box).toHaveValue('blue');
  await page.reload();
  await expect(box).toHaveValue('blue');
  await expect(page.getByRole('row')).toHaveCount(2);

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/u/0/en');
  await page.reload();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await page.getByRole('tab', { name: 'Trade partners' }).click();
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=blue');
  await expect(box).toHaveValue('blue');
  await page.getByRole('link', { name: 'Home' }).click();
  await page.getByRole('link', { name: 'Trade partners' }).click();
  await expect(page).toHaveURL('/u/0/en/PARTNER?q=blue');
  await expect(page.getByRole('tab')).toHaveCount(2);
});

test('an invalid search is ignored', async ({ page }) => {
  await page.goto(`/login?redirect=${encodeURIComponent(`/PARTNER?page=abc&q=${'x'.repeat(101)}`)}`);
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('the menu works again after an unknown address', async ({ page }) => {
  await page.goto('/login?redirect=/NOTHING_5');
  await signIn(page, 'acme', 'viewer');
  const missing = page.getByText('This page does not exist.');
  await expect(missing).toBeVisible();
  await page.getByRole('link', { name: 'Trade partners' }).click();
  await expect(page).toHaveURL('/u/0/en/PARTNER');
  await expect(missing).toBeHidden();
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
  await page.goBack();
  await expect(missing).toBeVisible();
  await page.goForward();
  await expect(missing).toBeHidden();
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
});
