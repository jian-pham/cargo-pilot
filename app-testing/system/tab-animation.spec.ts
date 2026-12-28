import { expect, test } from '@playwright/test';
import { open } from './session';

// The pictures that a trace takes start the animation again now and then, which would be counted here.
// Playwright sets this for a whole file only, so the test has its own.
test.use({ trace: 'off' });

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
