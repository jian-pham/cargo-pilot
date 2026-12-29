import { expect, test } from '@playwright/test';
import { goToTab, open, tabShown } from './session';

// The pictures that a trace takes start the animation again now and then, which would be counted here.
// Playwright sets this for a whole file only, so the test has its own.
test.use({ trace: 'off' });

test('a tab fades in each time it is shown, unless less motion is asked for', async ({ page }) => {
  await open(page, '/system/en/customers');
  await page.getByTestId('menu-packages').click();
  await expect(page).toHaveURL('/system/en/packages');
  await tabShown(page, 'packages');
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
  await goToTab(page, 'customers');
  await expect.poll(animations).toEqual(['enter']);
  await goToTab(page, 'packages');
  await expect.poll(animations).toEqual(['enter', 'enter']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await goToTab(page, 'customers');
  await page.waitForTimeout(100);
  expect(await animations()).toHaveLength(2);
});
