import { expect, type Page, test } from '@playwright/test';
import { call, cell, open, programCode, typeInto } from './session';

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

test('a page is open twice, each copy with its own search', async ({ page }) => {
  await open(page, '/system/en/customers?q=demo');
  await choose(page, 'customers', 'duplicate');
  await expect(page).toHaveURL('/system/en/customers?i=2&q=demo');
  await expect(page.getByTestId('tab-customers?i=2')).toHaveText('Customers (2)');
  await shown(page).getByTestId('search').fill('nobody-has-this');
  await shown(page).getByTestId('search').press('Enter');
  await expect(page).toHaveURL('/system/en/customers?i=2&q=nobody-has-this');
  await page.getByTestId('tab-customers').click();
  await expect(shown(page).getByTestId('search')).toHaveValue('demo');
  await shown(page).getByTestId('action-new').click();
  await expect(shown(page).getByTestId('action-table-save')).toBeEnabled();
  await page.getByTestId('tab-customers?i=2').click();
  await expect(shown(page).getByTestId('action-table-save')).toBeDisabled();
  await expect.poll(() => names(page)).toEqual(['customers', 'customers?i=2']);
});

test('at most ten tabs are open', async ({ page }) => {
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
  await expect.poll(() => calls).toEqual(['/api/system/customers']);
  await page.keyboard.press('Alt+w');
  await expect.poll(() => names(page)).toEqual(['packages']);
  await expect(page).toHaveURL('/system/en/packages');
});

test('a question covers its own tab only', async ({ page }) => {
  const code = programCode();
  await open(page, '/system/en/programs');
  await call(page, 'post', '/programs', { code, name: 'Visits' });
  await page.goto(`/system/en/programs?open=${code}`);
  await page.getByTestId('action-edit').click();
  await page.getByTestId('field-name').fill('Half typed');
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
  await expect(page.getByTestId('field-name')).toHaveValue('Half typed');
  await call(page, 'delete', `/programs/${code}`);
});

test('a tab fades in each time it is shown, unless less motion is asked for', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-packages').click();
  await expect(page).toHaveURL('/system/en/packages');
  await page.evaluate(() => {
    const started: string[] = [];
    (window as unknown as { started: string[] }).started = started;
    document.addEventListener('animationstart', (event) => {
      if ((event.target as Element).parentElement?.getAttribute('role') === 'tabpanel') started.push(event.animationName);
    });
  });
  const animations = () => page.evaluate(() => (window as unknown as { started: string[] }).started);
  await page.getByTestId('tab-customers').click();
  await expect.poll(animations).toEqual(['enter']);
  await page.getByTestId('tab-packages').click();
  await expect.poll(animations).toEqual(['enter', 'enter']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByTestId('tab-customers').click();
  await expect(page.getByTestId('tab-customers')).toHaveAttribute('aria-selected', 'true');
  await page.waitForTimeout(100);
  expect(await animations()).toHaveLength(2);
});
