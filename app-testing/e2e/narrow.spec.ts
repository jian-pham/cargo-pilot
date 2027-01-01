import { expect, test } from '@playwright/test';
import { expectNoStrip, expectToFit } from '../narrow';
import { openRow, signIn } from './session';

/** The screens of a company, by the code that also is an address. */
const LISTS = ['MDM_LOC_LCN', 'MDM_CMP_PTN', 'ADM_LOG_ACT', 'ADM_MNU_MST', 'ADM_MNU_PGM', 'ADM_MNU_ROL', 'ADM_SYS_MCD', 'ADM_ORG_OFC', 'ADM_ORG_USR'];
/** With something that each shows once it is loaded. */
const OTHERS = { '': 'h1', ACC_OPR_TRL: '[data-testid=search]', ACC_OPR_DFM: '[data-testid=field-customer]', ACC_OPR_DFG: '[role=grid]', ACC_OPR_DGR: '[data-testid=search]', ACC_OPR_DBL: '[data-testid=search]', ACC_OPR_DBL_new: '[data-testid=field-customer]', ADM_SYS_OPT: '[data-testid^=option-]', ADM_ORG_ROL_1: 'h1', PROFILE: 'h1' };

test('the sign-in fits a narrow window', async ({ page }) => {
  await page.goto('/login');
  await expectToFit(page, 'login');
});

test.describe('signed in', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await signIn(page, 'acme', 'admin');
  });

  test('every list fits a narrow window', async ({ page }) => {
    test.slow();
    for (const code of LISTS) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/u/0/en/${code}`);
      await expect(page.locator('[role=grid]').filter({ visible: true }).first(), code).toBeVisible();
      await expectToFit(page, code);
    }
  });

  test('every other screen fits a narrow window', async ({ page }) => {
    for (const [code, loaded] of Object.entries(OTHERS)) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/u/0/en/${code}`);
      await expect(page.locator('[role=tabpanel]:not([hidden])').locator(loaded).first(), code).toBeVisible();
      await expectToFit(page, code || 'home');
    }
  });

  test('the setup of a screen fits a narrow window', async ({ page }) => {
    await page.goto('/u/0/en/ADM_SYS_OPT');
    await page.getByRole('button', { name: 'Set up this screen' }).first().click();
    await expect(page.getByTestId('setup-panel')).toBeVisible();
    await expectToFit(page, 'setup of the list');
    await page.getByTestId('setup-view-form').click();
    await expectToFit(page, 'setup of the form');
  });

  test('a record fits a narrow window and leaves no strip of its list', async ({ page }) => {
    await page.goto('/u/0/en/ADM_ORG_USR');
    await openRow(page, 'acc');
    await expectNoStrip(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByTestId('action-edit').click();
    await expectToFit(page, 'the form of a user');
  });

  test('the form of a trial bill fits a narrow window', async ({ page }) => {
    await page.goto('/u/0/en/ACC_OPR_TRL?open=new');
    await expect(page.getByTestId('field-lines').getByRole('grid')).toBeVisible();
    await expectToFit(page, 'a new trial bill');
  });

  test('half of a screen shows the menu as icons, with their names under the mouse', async ({ page }) => {
    const menu = page.getByRole('navigation', { name: 'Menu' });
    await page.setViewportSize({ width: 960, height: 900 });
    await expect.poll(async () => Math.round((await menu.boundingBox())!.width)).toBe(48);
    await page.getByTestId('area-MDM').hover();
    await expect(page.locator('[data-slot=tooltip-content]')).toHaveText('Master data');
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(menu.getByText('Master data')).toBeVisible();
  });
});
