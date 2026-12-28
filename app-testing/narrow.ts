import { expect, type Page } from '@playwright/test';

/** Half of a large screen, half of a laptop, and a phone. */
export const WIDTHS = [960, 640, 390];

/** What does not fit: whatever reaches out of the window, or scrolls sideways. Only tables and strips of tabs may scroll sideways. */
const tooWide = (page: Page) => page.evaluate(() => {
  const inScroller = (e: Element) => e.closest('[role=grid], .gn-scroller, [role=tablist]') !== null;
  return [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => {
    if (inScroller(e) || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
    const { width, left, right } = e.getBoundingClientRect();
    // Texts for screen readers only are one pixel wide.
    if (width <= 1) return false;
    const scrolls = ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1;
    return scrolls || right > innerWidth + 1 || left < -1;
  }).map((e) => `${e.tagName.toLowerCase()} ${e.dataset.testid ?? e.className.toString().trim().slice(0, 60)}`);
});

/** Makes the window narrower while the screen is open, as a split view does, and expects everything to fit each time. */
export async function expectToFit(page: Page, name: string, widths = WIDTHS) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => tooWide(page), { message: `${name} at ${width} px` }).toEqual([]);
    const tab = page.getByRole('tab', { selected: true }).and(page.locator('[href]'));
    if (await tab.count()) await expect(tab, `the tab of ${name} at ${width} px`).toBeInViewport({ ratio: 0.9 });
  }
}

/** The open record stands beside a useful part of the list, or covers all of it. */
export async function expectNoStrip(page: Page, widths = WIDTHS) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.getByTestId('record-panel').filter({ visible: true }).evaluate((panel) => {
      const left = panel.getBoundingClientRect().left - panel.parentElement!.getBoundingClientRect().left;
      return left <= 1 || left >= 240;
    }), { message: `the record at ${width} px` }).toBe(true);
  }
}
