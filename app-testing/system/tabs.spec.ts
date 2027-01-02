import { expect, type Page, test } from '@playwright/test';
import { call, cell, open, typeInto, goToTab, tabShown } from './session';

const names = (page: Page) => page.getByRole('tab').evaluateAll((tabs) => tabs.map((tab) => (tab as HTMLElement).dataset.testid!.slice('tab-'.length)));
const shown = (page: Page) => page.locator('[role=tabpanel]:not([hidden])');
const choose = async (page: Page, tab: string, action: string) => {
  await page.getByTestId(`tab-${tab}`).click({ button: 'right' });
  await page.getByTestId(`action-${action}`).click();
};

test('each page opens in a tab that keeps its search and its text, also over a reload', async ({ page }) => {
  await open(page, '/system/en/customers?q=demo');
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'name', 'Half typed');
  await page.getByTestId('menu-packages').click();
  await expect(page).toHaveURL('/system/en/packages');
  await expect.poll(() => names(page)).toEqual(['customers', 'packages']);
  await expect(cell(page, 'new-1', 'name')).toBeHidden();
  await page.getByTestId('menu-customers').click();
  await expect(page).toHaveURL('/system/en/customers?q=demo');
  await expect(cell(page, 'new-1', 'name')).toHaveText('Half typed');

  await page.getByRole('button', { name: 'Close Customers' }).click();
  await page.getByTestId('action-cancel').click();
  await expect(cell(page, 'new-1', 'name')).toHaveText('Half typed');
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect.poll(() => names(page)).toEqual(['customers', 'packages']);
  await choose(page, 'customers', 'close-all');
  await expect.poll(() => names(page)).toEqual(['tenants']);
  await expect(page).toHaveURL('/system/en/tenants');
});

test('every tab has one width, and its title is shown under the mouse', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-starting-roles').click();
  await tabShown(page, 'starting-roles');
  const widths = await page.getByRole('tab').evaluateAll((tabs) => tabs.map((one) => one.parentElement!.getBoundingClientRect().width));
  expect(widths).toEqual([192, 192]);
  await page.getByTestId('tab-customers').hover();
  await expect(page.locator('[data-slot=tooltip-content]')).toHaveText('Customers');
});

test('a dragged tab moves only when it is dropped, and a line shows where to', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-starting-roles').click();
  await tabShown(page, 'starting-roles');
  // Held over another tab, only a line shows where it will stand.
  await page.getByTestId('tab-customers').hover();
  await page.mouse.down();
  const last = (await page.getByTestId('tab-starting-roles').boundingBox())!;
  await page.mouse.move(last.x + 130, last.y + 10, { steps: 5 });
  await expect(page.locator('[data-drop]')).toHaveCount(1);
  await expect(page.locator('[data-drop=after]').getByRole('tab')).toHaveAttribute('data-testid', 'tab-starting-roles');
  expect(await names(page)).toEqual(['customers', 'starting-roles']);
  await page.mouse.up();
  await expect.poll(() => names(page)).toEqual(['starting-roles', 'customers']);
  await expect(page.locator('[data-drop]')).toHaveCount(0);
});

test('moving a tab leaves the screens where they are', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-starting-roles').click();
  await tabShown(page, 'starting-roles');
  await page.evaluate(() => {
    const moved: string[] = [];
    (window as unknown as { moved: string[] }).moved = moved;
    const panels = document.querySelector('[role=tabpanel]')!.parentElement!;
    new MutationObserver((changes) => changes.forEach(({ addedNodes }) => addedNodes.forEach((node) => moved.push((node as HTMLElement).role ?? node.nodeName)))).observe(panels, { childList: true });
  });
  await page.getByTestId('tab-starting-roles').dragTo(page.getByTestId('tab-customers'), { targetPosition: { x: 4, y: 10 } });
  await expect.poll(() => names(page)).toEqual(['starting-roles', 'customers']);
  await page.getByTestId('tab-starting-roles').focus();
  await page.keyboard.press('Control+Shift+ArrowRight');
  await expect.poll(() => names(page)).toEqual(['customers', 'starting-roles']);
  expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved)).toEqual([]);
});

test('a refresh drops a search that is not drawn yet', async ({ page }) => {
  await open(page, '/system/en/customers');
  await expect(shown(page).getByRole('gridcell').first()).toBeVisible();
  // Both in one step, as on a slow device: the page is not drawn yet when the refresh is asked for.
  await page.evaluate(() => {
    window.history.pushState(null, '', '/system/en/customers?q=demo');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', altKey: true, bubbles: true }));
  });
  await expect(page).toHaveURL('/system/en/customers');
  await expect(shown(page).getByTestId('search')).toHaveValue('');
  await expect(shown(page).getByRole('gridcell').first()).toBeVisible();
});

test('a page is open twice, each copy with its own search', async ({ page }) => {
  await open(page, '/system/en/customers?q=demo');
  await choose(page, 'customers', 'duplicate');
  await tabShown(page, 'customers?i=2');
  await expect(page).toHaveURL('/system/en/customers?i=2&q=demo');
  await expect(page.getByTestId('tab-customers?i=2')).toHaveText('Customers (2)');
  await shown(page).getByTestId('search').fill('nobody-has-this');
  await shown(page).getByTestId('search').press('Enter');
  await expect(page).toHaveURL('/system/en/customers?i=2&q=nobody-has-this');
  await goToTab(page, 'customers');
  await expect(shown(page).getByTestId('search')).toHaveValue('demo');
  await shown(page).getByTestId('action-new').click();
  await expect(shown(page).getByTestId('action-table-save')).toBeEnabled();
  await goToTab(page, 'customers?i=2');
  await expect(shown(page).getByTestId('action-table-save')).toBeDisabled();
  await expect.poll(() => names(page)).toEqual(['customers', 'customers?i=2']);
});

test('at most ten tabs are open', async ({ page }) => {
  // Ten tables of the log, which the other tests fill meanwhile: 6 s alone, 27 s among them.
  test.slow();
  await open(page, '/system/en/log');
  for (let count = 2; count <= 10; count++) {
    await choose(page, 'log', 'duplicate');
    await expect(page.getByRole('tab')).toHaveCount(count);
  }
  await expect(page).toHaveURL('/system/en/log?i=10');
  await page.getByTestId('menu-packages').click();
  await expect(page.getByText('Close a tab first: at most 10 can be open.')).toBeVisible();
  await expect(page).toHaveURL('/system/en/log?i=10');
});

test('the keys go through the tabs, load one again and close it', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-packages').click();
  await expect(page).toHaveURL('/system/en/packages');
  // All that this page asks for has come, so that later calls are those of the refreshed one.
  await expect(shown(page).locator('[data-row-id]').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Alt+PageDown');
  await expect(page).toHaveURL('/system/en/customers');
  const calls: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/api/system/')) calls.push(new URL(request.url()).pathname); });
  await page.keyboard.press('Alt+r');
  await expect.poll(() => calls).toEqual(['/api/system/context', '/api/system/customers']);
  await page.keyboard.press('Alt+w');
  await expect.poll(() => names(page)).toEqual(['packages']);
  await expect(page).toHaveURL('/system/en/packages');
});

test('refreshing starts a page over, without its search, its text and its open record', async ({ page }) => {
  await open(page, '/system/en/customers?q=demo');
  await page.getByTestId('action-new').click();
  await typeInto(page, 'new-1', 'name', 'Half typed');
  await choose(page, 'customers', 'refresh');
  await page.getByTestId('action-confirm').click();
  await expect(page).toHaveURL('/system/en/customers');
  await expect(shown(page).getByTestId('search')).toHaveValue('');
  await expect(shown(page).locator('[data-row-id]').first()).toBeVisible();
  await expect(cell(page, 'new-1', 'name')).toHaveCount(0);

  await open(page, '/system/en/starting-roles?open=ACCOUNTANT');
  await expect(page.getByTestId('record-panel')).toBeVisible();
  await choose(page, 'starting-roles', 'refresh');
  await expect(page).toHaveURL('/system/en/starting-roles');
  await expect(page.getByTestId('record-panel')).toHaveCount(0);
});

test('a question covers its own tab only', async ({ page }) => {
  await open(page, '/system/en/starting-roles?open=ACCOUNTANT');
  await page.getByTestId('action-edit').click();
  await page.getByTestId('right-user:write').click();
  await page.keyboard.press('Alt+w');
  const question = page.getByRole('alertdialog');
  await expect(question).toBeVisible();
  await page.getByTestId('menu-customers').click();
  await expect(page).toHaveURL('/system/en/customers');
  await expect(question).toBeHidden();
  await shown(page).getByTestId('search').fill('cust01');
  await shown(page).getByTestId('search').press('Enter');
  await expect(page).toHaveURL('/system/en/customers?q=cust01');
  await page.keyboard.press('Alt+PageUp');
  await expect(question).toBeVisible();
  await page.getByTestId('action-cancel').click();
  await expect(question).toBeHidden();
  await expect(page.getByTestId('right-user:write')).toBeChecked();
});
