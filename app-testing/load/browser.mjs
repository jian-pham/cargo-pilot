// One user in a real browser, for as long as it is told. Prints the milliseconds as JSON. Usage: node load/browser.mjs <address> <seconds>
import { chromium } from '@playwright/test';

const [address, seconds] = process.argv.slice(2);
const until = Date.now() + Number(seconds) * 1000;
const samples = { 'browser-list': [], 'browser-menu': [], 'browser-tab': [] };

const browser = await chromium.launch();
const first = await browser.newContext({ baseURL: address });
const page = await first.newPage();
await page.goto('/login');
await page.getByTestId('field-tenant').fill('acme');
await page.getByTestId('field-loginId').fill('viewer');
await page.getByTestId('field-password').fill('cargopilot');
await page.getByTestId('action-submit').click();
await page.locator('[data-ready=true]').waitFor();
const storageState = await first.storageState();
await first.close();

/** From a click until something is on the screen, on the page's own clock: Playwright's own waiting would be measured too. */
async function answerTo(tab, click, shown) {
  const waiting = tab.evaluate((selector) => new Promise((done) => {
    let from = 0;
    addEventListener('pointerdown', () => { from = performance.now(); }, { capture: true, once: true });
    const look = () => {
      if (from && document.querySelector(selector)?.checkVisibility()) requestAnimationFrame(() => done(performance.now() - from));
      else requestAnimationFrame(look);
    };
    look();
  }), shown);
  await tab.locator(click).click();
  return waiting;
}

do {
  // A new context has an empty cache, as on the first visit of the day.
  const context = await browser.newContext({ baseURL: address, storageState });
  const tab = await context.newPage();
  await tab.addInitScript(() => {
    new PerformanceObserver((list) => { window.largest = list.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await tab.goto('/u/0/en/MDM_CMP_PTN');
  await tab.locator('[data-ready=true]').waitFor();
  await tab.getByText('BLUEOCEAN').first().waitFor();
  await tab.waitForTimeout(500);
  samples['browser-list'].push(await tab.evaluate(() => window.largest));
  samples['browser-menu'].push(await answerTo(tab, '[data-testid=area-MDM]', '[data-testid=menu-MDM_CMP_PTN]'));
  await tab.keyboard.press('Escape');
  await tab.getByTestId('menu-MDM_CMP_PTN').waitFor({ state: 'hidden' });
  await tab.getByTestId('menu-HOME').click();
  await tab.locator('[data-testid=tab-HOME][aria-selected=true]').waitFor();
  samples['browser-tab'].push(await answerTo(tab, '[data-testid=tab-MDM_CMP_PTN]', '[data-testid=tab-MDM_CMP_PTN][aria-selected=true]'));
  await context.close();
} while (Date.now() < until);
await browser.close();
console.log(JSON.stringify(samples));
