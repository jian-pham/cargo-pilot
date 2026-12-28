import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, test } from '@playwright/test';
import { confirmSave, openScreen, signIn } from './session';

/** Calls the backend as this user, the way the screens of roles and users will. */
async function caller(request: APIRequestContext, loginId: string) {
  const login = await request.post('/api/auth/login', { data: { tenant: 'acme', loginId, password: 'cargopilot' } });
  const headers = { authorization: `Bearer ${(await login.json()).data.accessToken}` };
  return async (method: 'GET' | 'POST' | 'PUT', path: string, data?: object) => {
    const answer = await request.fetch(`/api${path}`, { method, headers: { ...headers, 'Idempotency-Key': randomUUID() }, data });
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true);
    return (await answer.json()).data;
  };
}

test('roles AC-3, AC-5: a control that is taken away in the middle of work hides its button, and the typed text stays', async ({ page, request }) => {
  const call = await caller(request, 'admin');
  const name = `e2e-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const { role } = await call('POST', '/roles', { code: name.toUpperCase(), name, controls: ['partner:read', 'partner:write'] });
  const { user, link } = await call('POST', '/users',
    { loginId: name, displayName: name, email: `${name}@example.com`, office: 'SGN', roles: [name.toUpperCase()], language: 'en' });
  const token = String(link).split('#acme.')[1];
  expect((await request.post('/api/auth/password-link', { data: { tenant: 'acme', token, password: 'a long password' } })).status()).toBe(204);

  await page.goto('/login');
  await signIn(page, 'acme', name, 'a long password');
  await expect(page.getByTestId('area-ADM')).toHaveCount(0);
  await openScreen(page, 'MDM_CMP_PTN');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByLabel('Code').fill(name);
  await page.getByLabel('Name').fill('Half typed');

  const { role: changed } = await call('PUT', `/roles/${role.id}/controls`, { controls: ['partner:read'], version: role.version });
  await page.getByRole('button', { name: 'Save' }).click();
  await confirmSave(page);
  await expect(page.getByText('You can view this record but not change it.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect(page.getByRole('button', { name: 'New', exact: true })).toHaveCount(0);

  // Without any control the screen itself is gone.
  await call('PUT', `/roles/${role.id}/controls`, { controls: [], version: changed.version });
  await page.getByRole('searchbox').fill('blue');
  await page.getByRole('searchbox').press('Enter');
  // The other open tab lost its screen too, and is hidden.
  await expect(page.getByText('You do not have access to this screen.').filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);

  // The package has a limit of active users. Choosing the password was a change of the user too.
  const { version } = await call('GET', `/users/${user.id}`);
  await call('PUT', `/users/${user.id}`,
    { displayName: name, email: user.email, office: 'SGN', roles: [name.toUpperCase()], language: 'en', active: false, version });
});
