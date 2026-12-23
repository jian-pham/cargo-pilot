import { expect, type Page, test } from '@playwright/test';

async function signIn(page: Page, tenant: string, loginId: string, password = 'cargopilot') {
  await page.getByLabel('Company').fill(tenant);
  await page.getByLabel('Login ID').fill(loginId);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

const uniqueCode = () => `E2E-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

test('an unknown visitor signs in and lands on the page they asked for', async ({ page }) => {
  await page.goto('/partners');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await signIn(page, 'acme', 'admin', 'wrong');
  await expect(page.getByRole('alert').filter({ hasText: 'wrong' })).toBeVisible();
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0/partners');
  await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
});

test('the server renders the screen with its data', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('heading', { name: 'Hello, Vera Viewer' })).toBeVisible();
  // The cookie is scoped to the account's path, so send it by hand: this is the raw HTML, no script has run.
  const cookie = (await page.context().cookies(new URL('/u/0', page.url()).href)).map((c) => `${c.name}=${c.value}`).join('; ');
  const html = await (await page.request.get('/u/0/partners', { headers: { cookie } })).text();
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
  expect(markup).toContain('Blue Ocean Garments');
  expect(markup).toContain('Trade partners');
  await expect(async () => expect((await page.request.get('/u/0/nothing-here', { headers: { cookie } })).status()).toBe(404)).toPass({ timeout: 5000 });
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
  await expect(page).toHaveURL(/\/u\/0\/partners\/\d+$/);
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
  await page.goto('/login?redirect=/partners');
  await signIn(page, 'acme', 'viewer');
  await page.getByRole('link', { name: 'BLUEOCEAN' }).click();
  await expect(page.getByLabel('Name')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
});

test('two companies in one browser stay apart, and signing out ends both', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await expect(page).toHaveURL('/u/0');
  await page.goto('/login?add=1&redirect=/partners');
  await signIn(page, 'globex', 'admin');
  await expect(page).toHaveURL('/u/1/partners');
  await expect(page.getByText('Blue Ocean Garments (cargopilot_globex)')).toBeVisible();

  const other = await context.newPage();
  await other.goto('/u/0/partners');
  await expect(other.getByText('Blue Ocean Garments (cargopilot_acme)')).toBeVisible();

  await other.getByText('Administrator · acme').click();
  await other.getByRole('button', { name: 'Sign out of all accounts' }).click();
  await expect(other.getByText('globex / admin · Signed out')).toBeVisible();
  await page.goto('/u/1/partners');
  await expect(page).toHaveURL(/\/login/);
});

test('an expired access token is renewed without the user noticing', async ({ page, context }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'acc');
  await expect(page.getByRole('heading', { name: /Hello/ })).toBeVisible();
  await context.clearCookies({ name: 'cp_access_0' });
  await page.goto('/u/0/partners');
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
