import { type APIRequestContext, expect, test } from '@playwright/test';
import { openMenu, openRow, openScreen, panel, rowEntry, rowOf, signIn } from './session';

/** Sets the buttons of a screen as the system administrator, for every company. */
async function system(request: APIRequestContext) {
  const login = await request.post('/api/system/auth/login', { data: { loginId: 'sysadmin', password: 'cargopilot' } });
  const headers = { Authorization: `Bearer ${(await login.json()).data.accessToken}` };
  return async (program: string, groups: object[], buttons: object[]) => {
    const path = `/api/system/programs/${program}/buttons`;
    const { version } = (await (await request.get(path, { headers })).json()).data;
    const answer = await request.put(path, { headers, data: { version, controls: null, groups, buttons } });
    expect(answer.ok(), await answer.text()).toBe(true);
  };
}

const button = (id: string, name: string, place: string, more: object = {}) => ({ id, name, place, function: 'open-program', target: 'MDM_LOC_LCN', ...more });

test('buttons AC-1, AC-3, AC-6 what is set for a screen is drawn above the list, in the panel and in the menu of a row', async ({ page, request }) => {
  const set = await system(request);
  try {
    await set('ADM_ORG_OFC', [{ id: 'group', name: 'Go to', names: {}, menu: true }], [
      button('locations', 'E2E locations', 'LIST', { group: 'group', icon: 'list' }), button('partners', 'E2E partners', 'LIST', { group: 'group', target: 'MDM_CMP_PTN' }),
      button('grey', 'E2E grey', 'PANEL', { conditions: [{ field: 'active', comparison: 'IS', values: ['false'] }], otherwise: 'GREY', reason: 'Only for a closed office' }),
      button('gone', 'E2E gone', 'PANEL', { conditions: [{ field: 'active', comparison: 'IS', values: ['false'] }] }),
      button('one', 'E2E one', 'ROW', { conditions: [{ field: 'code', comparison: 'NOT_EMPTY', values: [] }] }),
    ]);
    await page.goto('/login');
    await signIn(page, 'acme', 'admin');
    await openScreen(page, 'ADM_ORG_OFC', 'ADM');
    const code = await page.locator('.gn-pane-center [data-row-id] [role=gridcell]').first().innerText();
    await openRow(page, code);
    await expect(panel(page).getByTestId('action-grey')).toBeDisabled();
    await expect(panel(page).getByTitle('Only for a closed office')).toBeVisible();
    await expect(panel(page).getByTestId('action-gone')).toHaveCount(0);
    await panel(page).getByTestId('action-close-panel').click();
    await openMenu(page, rowOf(page, code));
    await expect(rowEntry(page, 'one')).toHaveText('E2E one');
    await page.keyboard.press('Escape');
    await page.getByTestId('group-group').click();
    await expect(page.getByTestId('action-partners')).toBeVisible();
    await page.getByTestId('action-locations').click();
    await expect(page.getByTestId('tab-MDM_LOC_LCN')).toHaveAttribute('aria-selected', 'true');
  } finally {
    await set('ADM_ORG_OFC', [], []);
  }
});
