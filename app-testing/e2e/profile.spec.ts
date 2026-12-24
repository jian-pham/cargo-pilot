import { expect, test } from '@playwright/test';
import { choose, signIn } from './session';

test('the account menu says company and office, and leads to the profile', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await page.getByTestId('account-menu').click();
  await expect(page.getByTestId('account-place')).toContainText('Company: Acme Forwarding');
  await expect(page.getByTestId('account-place')).toContainText('Office: Ho Chi Minh City');
  await page.getByTestId('action-profile').click();
  await expect(page).toHaveURL('/u/0/en/PROFILE');
  await expect(page.getByTestId('tab-PROFILE')).toHaveText('Profile settings');
  const panel = page.getByRole('tabpanel');
  await expect(panel).toContainText('Asia/Ho_Chi_Minh');
  await choose(page, panel.getByTestId('theme'), 'Dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(panel.getByTestId('theme')).toContainText('Dark');
  await choose(page, panel.getByTestId('language'), 'Tiếng Việt');
  await expect(page).toHaveURL('/u/0/vi/PROFILE');
  await expect(page.getByTestId('tab-PROFILE')).toHaveText('Cài đặt hồ sơ');
});
