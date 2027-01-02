import { expect, type Page, test } from '@playwright/test';
import { chooseInMenu, confirmSave, openRow, panel, openScreen, search, signIn, goToTab, tabShown } from './session';

/** Also while a question is open, which hides them from screen readers. */
const names = (page: Page) => page.getByRole('tab', { includeHidden: true }).evaluateAll((tabs) => tabs.map((tab) => (tab as HTMLElement).dataset.testid!.slice('tab-'.length)));
const choose = async (page: Page, tab: string, action: string) => {
  await page.getByTestId(`tab-${tab}`).click({ button: 'right' });
  await page.getByTestId(`action-${action}`).click();
};

/** Home, the list, two new records. The second new record is shown. */
test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await signIn(page, 'acme', 'admin');
  await openScreen(page, 'ADM_ORG_ROL', 'ADM');
  await page.getByTestId('action-new').click();
  await page.getByLabel('Name').fill('Half typed');
  await goToTab(page, 'ADM_ORG_ROL');
  await page.getByTestId('action-new').click();
  await expect.poll(() => names(page)).toEqual(['HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2']);
});

test('every tab has one width, and a long title is cut and shown whole under the mouse', async ({ page }) => {
  const long = 'Roles of every office and of every department of the company';
  await page.route('**/api/context', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    for (const program of body.data.programs) if (program.code === 'ADM_ORG_ROL') program.name = long;
    await route.fulfill({ response, json: body });
  });
  const tab = page.getByTestId('tab-ADM_ORG_ROL');
  await choose(page, 'ADM_ORG_ROL', 'refresh');
  await expect(tab).toHaveText(long);
  const widths = await page.getByRole('tab').evaluateAll((tabs) => tabs.map((one) => one.parentElement!.getBoundingClientRect().width));
  expect(new Set(widths)).toEqual(new Set([192]));
  expect(await tab.evaluate((one) => one.scrollWidth > one.clientWidth && getComputedStyle(one).textOverflow)).toBe('ellipsis');
  const tip = page.locator('[data-slot=tooltip-content]');
  await expect(tip).toHaveCount(0);
  await tab.hover();
  await expect(tip).toHaveText(long);
  await expect(tip).toBeInViewport({ ratio: 1 });
  // The menu of the tab takes its place.
  await tab.click({ button: 'right' });
  await expect(page.getByTestId('action-close')).toBeVisible();
  await expect(tip).toHaveCount(0);
});

test('tabs are closed to the left, to the right, and all together', async ({ page }) => {
  await choose(page, 'ADM_ORG_ROL', 'close-left');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2']);
  // One of these holds text that is not saved.
  await choose(page, 'ADM_ORG_ROL', 'close-right');
  await page.getByTestId('action-cancel').click();
  await expect(page.getByRole('tab')).toHaveCount(3);
  await choose(page, 'ADM_ORG_ROL', 'close-right');
  await page.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL']);
  await expect(page).toHaveURL('/u/0/en/roles');
  await choose(page, 'ADM_ORG_ROL', 'close-all');
  await expect.poll(() => names(page)).toEqual(['HOME']);
  await expect(page).toHaveURL('/u/0/en');
});

test('the question before a tab closes stands in that tab, one for each', async ({ page }) => {
  const question = page.getByRole('alertdialog');
  await page.getByRole('textbox', { name: 'Name' }).fill('Second');
  await goToTab(page, 'HOME');
  // Asked from elsewhere, it opens the tab that it is about.
  await choose(page, 'ADM_ORG_ROL_new', 'close');
  await expect(page).toHaveURL('/u/0/en/roles/new');
  await expect(question).toBeVisible();
  await choose(page, 'ADM_ORG_ROL_new?i=2', 'close');
  await expect(page).toHaveURL('/u/0/en/roles/new?i=2');
  await expect(question).toBeVisible();
  await goToTab(page, 'ADM_ORG_ROL');
  await expect(question).toBeHidden();
  await goToTab(page, 'ADM_ORG_ROL_new');
  await question.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new?i=2']);
  // The other question was not answered by that.
  await goToTab(page, 'ADM_ORG_ROL_new?i=2');
  await question.getByTestId('action-cancel').click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Second');
});

test('text typed in another tab after the question is asked about too', async ({ page }) => {
  const question = page.getByRole('alertdialog');
  await choose(page, 'ADM_ORG_ROL', 'close-others');
  await expect(page).toHaveURL('/u/0/en/roles/new');
  await expect(question).toBeVisible();
  await goToTab(page, 'ADM_ORG_ROL_new?i=2');
  await page.getByRole('textbox', { name: 'Name' }).fill('Typed later');
  await goToTab(page, 'ADM_ORG_ROL_new');
  await question.getByTestId('action-confirm').click();
  await expect(question).toBeVisible();
  await expect.poll(() => names(page)).toHaveLength(4);
  await question.getByTestId('action-confirm').click();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL']);
});

test('closing the others keeps one tab and shows it', async ({ page }) => {
  await choose(page, 'ADM_ORG_ROL_new', 'close-others');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new']);
  await expect(page).toHaveURL('/u/0/en/roles/new');
  await expect(page.getByLabel('Name')).toHaveValue('Half typed');
});

test('a tab is dragged to another place, which a reload keeps', async ({ page }) => {
  await page.getByTestId('tab-ADM_ORG_ROL_new?i=2').dragTo(page.getByTestId('tab-HOME'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new']);
  await page.getByTestId('tab-HOME').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'ADM_ORG_ROL', 'HOME', 'ADM_ORG_ROL_new']);
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'ADM_ORG_ROL', 'HOME', 'ADM_ORG_ROL_new']);
});

test('a dragged tab moves only when it is dropped, and a line shows where to', async ({ page }) => {
  const before = ['HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2'];
  // Held over another tab, only a line shows where it will stand.
  await page.getByTestId('tab-HOME').hover();
  await page.mouse.down();
  const last = (await page.getByTestId('tab-ADM_ORG_ROL_new?i=2').boundingBox())!;
  await page.mouse.move(last.x + 130, last.y + 10, { steps: 5 });
  await expect(page.locator('[data-drop]')).toHaveCount(1);
  await expect(page.locator('[data-drop=after]').getByRole('tab')).toHaveAttribute('data-testid', 'tab-ADM_ORG_ROL_new?i=2');
  expect(await names(page)).toEqual(before);
  // Let go outside the strip, nothing moves.
  await page.mouse.move(last.x, last.y + 300, { steps: 5 });
  await expect(page.locator('[data-drop]')).toHaveCount(0);
  await page.mouse.up();
  expect(await names(page)).toEqual(before);

  await page.getByTestId('tab-HOME').hover();
  await page.mouse.down();
  await page.mouse.move(last.x + 10, last.y + 10, { steps: 5 });
  await expect(page.locator('[data-drop=before]').getByRole('tab')).toHaveAttribute('data-testid', 'tab-ADM_ORG_ROL_new?i=2');
  await page.mouse.up();
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL', 'ADM_ORG_ROL_new', 'HOME', 'ADM_ORG_ROL_new?i=2']);
  await expect(page.locator('[data-drop]')).toHaveCount(0);
});

test('moving a tab leaves the screens where they are', async ({ page }) => {
  await page.evaluate(() => {
    const moved: string[] = [];
    (window as unknown as { moved: string[] }).moved = moved;
    const panels = document.querySelector('[role=tabpanel]')!.parentElement!;
    new MutationObserver((changes) => changes.forEach(({ addedNodes }) => addedNodes.forEach((node) => moved.push((node as HTMLElement).role ?? node.nodeName)))).observe(panels, { childList: true });
  });
  // To the left and back to the right, as either way another screen could be the one that moves.
  await page.getByTestId('tab-ADM_ORG_ROL_new?i=2').dragTo(page.getByTestId('tab-HOME'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['ADM_ORG_ROL_new?i=2', 'HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new']);
  await page.getByTestId('tab-ADM_ORG_ROL_new?i=2').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['HOME', 'ADM_ORG_ROL_new?i=2', 'ADM_ORG_ROL', 'ADM_ORG_ROL_new']);
  expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved)).toEqual([]);
});

test('refreshing loads one tab again and leaves the others alone', async ({ page }) => {
  await goToTab(page, 'ADM_ORG_ROL');
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(new URL(request.url()).pathname); });
  await choose(page, 'ADM_ORG_ROL', 'refresh');
  await expect(page.getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toBeVisible();
  // The rights and buttons of the screens, and its rows.
  expect(calls).toEqual(['/api/context', '/api/roles']);
  await choose(page, 'ADM_ORG_ROL_new', 'refresh');
  await page.getByTestId('action-confirm').click();
  await goToTab(page, 'ADM_ORG_ROL_new');
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('');
});

test('refreshing starts a tab over: no search, no open record, and all its data again', async ({ page }) => {
  await openScreen(page, 'ADM_ORG_USR', 'ADM');
  await search(page, 'admin');
  await expect(page).toHaveURL('/u/0/en/users?q=admin');
  await openRow(page, 'admin');
  await expect(page).toHaveURL(/open=\d+/);
  await page.waitForLoadState('networkidle');
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(request.url().replace(/^.*\/api/, '')); });
  await choose(page, 'ADM_ORG_USR', 'refresh');
  await expect(page).toHaveURL('/u/0/en/users');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByTestId('search')).toHaveValue('');
  await expect.poll(() => calls.filter((call) => /^\/users(\?|$)/.test(call))).toHaveLength(1);
  await expect.poll(() => calls.some((call) => call.startsWith('/user-limit'))).toBe(true);
  expect(calls.join()).not.toContain('q=admin');
});

test('refreshing a record that is open twice leaves the text in the other tab', async ({ page }) => {
  const name = page.locator('[role=tabpanel]:not([hidden])').getByRole('textbox', { name: 'Name' });
  await goToTab(page, 'ADM_ORG_ROL');
  await openRow(page, 'ACCOUNTANT');
  await expect(page).toHaveURL(/roles\/\d+$/);
  const id = page.url().split('/').at(-1)!;
  const before = await name.inputValue();
  await choose(page, `ADM_ORG_ROL_${id}`, 'duplicate');
  await tabShown(page, `ADM_ORG_ROL_${id}?i=2`);
  await expect(page).toHaveURL(/i=2$/);
  await name.fill('Typed in the copy');
  await goToTab(page, `ADM_ORG_ROL_${id}`);
  const loaded = page.waitForResponse((response) => response.url().includes(`/api/roles/${id}`));
  await choose(page, `ADM_ORG_ROL_${id}`, 'refresh');
  await loaded;
  await expect(name).toHaveValue(before);
  await goToTab(page, `ADM_ORG_ROL_${id}?i=2`);
  await expect(name).toHaveValue('Typed in the copy');
});

test('a refreshed tab without its search asks again, also for what another tab shows', async ({ page }) => {
  await goToTab(page, 'ADM_ORG_ROL');
  await choose(page, 'ADM_ORG_ROL', 'duplicate');
  await tabShown(page, 'ADM_ORG_ROL?i=2');
  await expect(page).toHaveURL('/u/0/en/roles?i=2');
  await search(page, 'oper');
  await expect(page).toHaveURL('/u/0/en/roles?i=2&q=oper');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toHaveCount(0);
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('gridcell', { name: 'OPERATOR', exact: true })).toBeVisible();
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/')) calls.push(request.url().replace(/^.*\/api/, '')); });
  await choose(page, 'ADM_ORG_ROL?i=2', 'refresh');
  await expect(page).toHaveURL('/u/0/en/roles?i=2');
  await expect.poll(() => calls.filter((call) => /^\/roles(\?|$)/.test(call))).toHaveLength(1);
});

test('a refresh drops a search that is not drawn yet', async ({ page }) => {
  const shown = page.locator('[role=tabpanel]:not([hidden])');
  await goToTab(page, 'ADM_ORG_ROL');
  await expect(shown.getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toBeVisible();
  // Both in one step, as on a slow device: the page is not drawn yet when the refresh is asked for.
  await page.evaluate(() => {
    window.history.pushState(null, '', '/u/0/en/roles?q=oper');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', altKey: true, bubbles: true }));
  });
  await expect(page).toHaveURL('/u/0/en/roles');
  await expect(shown.getByTestId('search')).toHaveValue('');
  await expect(shown.getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toBeVisible();
});

test('a refreshed tab says when the rights and buttons could not be loaded again', async ({ page }) => {
  await goToTab(page, 'ADM_ORG_ROL');
  await page.route('**/api/context', (route) => route.fulfill({ status: 503, contentType: 'application/problem+json', body: JSON.stringify({ status: 503, code: 'unavailable', message: 'Not now', detail: 'x', fields: [] }) }));
  await choose(page, 'ADM_ORG_ROL', 'refresh');
  const notice = page.getByText('This could not be loaded again.').filter({ visible: true });
  await expect(notice).toBeVisible();
  await expect(page.getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toBeVisible();
  await page.unroute('**/api/context');
  await choose(page, 'ADM_ORG_ROL', 'refresh');
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole('gridcell', { name: 'ACCOUNTANT', exact: true })).toBeVisible();
});

test('two tabs are refreshed at once, and a record that is saved late does not open in the new screen', async ({ page }) => {
  await openScreen(page, 'ADM_ORG_OFC', 'ADM');
  let answer = () => {};
  const held = new Promise<void>((resolve) => { answer = resolve; });
  // Nothing is saved: the answer is made here, and comes when the test wants it.
  await page.route('**/api/offices', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    await held;
    await route.fulfill({ status: 201, json: { data: { ...route.request().postDataJSON(), id: 987654, version: 0, active: true }, meta: null } });
  });
  await page.getByTestId('action-new').filter({ visible: true }).click();
  await panel(page).getByLabel('Code').fill('LATE');
  await panel(page).getByLabel('Name', { exact: true }).fill('Late');
  await panel(page).getByTestId('field-timeZone').fill('Toronto');
  await page.getByRole('option', { name: 'America/Toronto' }).click();
  const sent = page.waitForRequest((request) => request.method() === 'POST' && request.url().endsWith('/api/offices'));
  await panel(page).getByTestId('action-submit').click();
  await confirmSave(page);
  await sent;
  await choose(page, 'ADM_ORG_OFC', 'refresh');
  await page.getByTestId('action-confirm').filter({ visible: true }).click();
  await expect(page).toHaveURL('/u/0/en/offices');
  // The other one does not wait for its turn.
  await choose(page, 'ADM_ORG_ROL_new', 'refresh');
  await page.getByTestId('action-confirm').filter({ visible: true }).click();
  answer();
  await expect(page.getByRole('textbox', { name: 'Name' }).filter({ visible: true })).toHaveValue('');
  await expect(page).toHaveURL('/u/0/en/roles/new');
  await goToTab(page, 'ADM_ORG_OFC');
  await expect(page).toHaveURL('/u/0/en/offices');
  await expect(page.locator('[role=tabpanel]:not([hidden])').getByRole('grid')).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
});

test('a screen is open twice, each copy with its own search', async ({ page }) => {
  const shown = page.locator('[role=tabpanel]:not([hidden])');
  await choose(page, 'ADM_ORG_ROL', 'duplicate');
  await tabShown(page, 'ADM_ORG_ROL?i=2');
  await expect(page).toHaveURL('/u/0/en/roles?i=2');
  await expect.poll(() => names(page)).toEqual(['HOME', 'ADM_ORG_ROL', 'ADM_ORG_ROL?i=2', 'ADM_ORG_ROL_new', 'ADM_ORG_ROL_new?i=2']);
  await expect(page.getByTestId('tab-ADM_ORG_ROL?i=2')).toHaveText('Roles (2)');
  await shown.getByTestId('search').fill('oper');
  await shown.getByTestId('search').press('Enter');
  await expect(page).toHaveURL('/u/0/en/roles?i=2&q=oper');
  await expect(shown.getByRole('gridcell', { name: 'ADMIN', exact: true })).toHaveCount(0);
  await goToTab(page, 'ADM_ORG_ROL');
  await expect(shown.getByRole('gridcell', { name: 'ADMIN', exact: true })).toBeVisible();
  await page.goBack();
  await expect(shown.getByTestId('search')).toHaveValue('oper');
  // The menu leads to the copy that is shown, and to what is left when the first one is closed.
  await chooseInMenu(page, 'ADM_ORG_ROL', 'ADM');
  await expect(page).toHaveURL('/u/0/en/roles?i=2&q=oper');
  await choose(page, 'ADM_ORG_ROL', 'close');
  await goToTab(page, 'HOME');
  await chooseInMenu(page, 'ADM_ORG_ROL', 'ADM');
  await expect(page).toHaveURL('/u/0/en/roles?i=2&q=oper');
});

test('at most ten tabs are open, and one more leaves the user where they are', async ({ page }) => {
  for (let count = 5; count <= 10; count++) {
    await choose(page, 'HOME', 'duplicate');
    await expect(page.getByRole('tab')).toHaveCount(count);
  }
  const address = '/u/0/en?i=7';
  await expect(page).toHaveURL(address);
  await choose(page, 'HOME', 'duplicate');
  await expect(page.getByText('Close a tab first: at most 10 can be open.')).toBeVisible();
  await chooseInMenu(page, 'ADM_ORG_USR', 'ADM');
  await expect(page).toHaveURL(address);
  await expect(page.getByRole('tab')).toHaveCount(10);
  await choose(page, 'HOME', 'close');
  await expect(page.getByText('Close a tab first')).toHaveCount(0);
});

test('a tab fades in each time it is shown, unless less motion is asked for', async ({ page }) => {
  await tabShown(page, 'ADM_ORG_ROL_new?i=2');
  await page.evaluate(async () => {
    // The animation of the tab that was just shown has begun by then, and is not counted.
    for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame);
    const started: string[] = [];
    (window as unknown as { started: string[] }).started = started;
    document.addEventListener('animationstart', (event) => {
      if ((event.target as Element).parentElement?.getAttribute('role') === 'tabpanel') started.push(event.animationName);
    });
  });
  const animations = () => page.evaluate(() => (window as unknown as { started: string[] }).started);
  await goToTab(page, 'HOME');
  await expect.poll(animations).toEqual(['enter']);
  await goToTab(page, 'ADM_ORG_ROL');
  await expect.poll(animations).toEqual(['enter', 'enter']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await goToTab(page, 'HOME');
  await page.waitForTimeout(100);
  expect(await animations()).toHaveLength(2);
});
