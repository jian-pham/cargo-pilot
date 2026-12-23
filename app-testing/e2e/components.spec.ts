import { expect, test } from '@playwright/test';
import { signIn } from './session';

// The trial page exists only in a build with NEXT_PUBLIC_TRIAL=on. TRIAL=on says that this is one.
test.skip(process.env.TRIAL !== 'on', 'the application was built without the trial pages');

test.beforeEach(async ({ page }) => {
  await page.goto('/login?redirect=/COMPONENTS');
  await signIn(page, 'acme', 'viewer');
  await expect(page.getByRole('heading', { name: 'Components' })).toBeVisible();
});

test('every kind of field is filled and gives its value', async ({ page }) => {
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Required')).toHaveCount(5);

  await page.getByTestId('field-reference').fill('REF-1');
  await page.getByTestId('field-mode').click();
  await page.getByRole('option', { name: 'Sea' }).click();
  // Accents may be left out.
  await page.getByTestId('field-port').fill('hai phong');
  await page.getByRole('option', { name: /VNHPH/ }).click();
  await page.getByRole('radio', { name: 'Collect' }).click();
  await page.getByTestId('field-note').fill('Fragile');
  await page.getByRole('checkbox', { name: 'Insured' }).click();
  await page.getByRole('switch', { name: 'Notify' }).click();

  const departure = page.getByTestId('field-departure');
  await departure.fill('31/02/2026');
  await page.getByTestId('action-submit').click();
  await expect(page.getByText('Not a date.')).toBeVisible();
  await departure.fill('24122026');
  await departure.blur();
  await expect(departure).toHaveValue('24/12/2026');
  await page.getByRole('button', { name: 'Open the calendar of Departure' }).click();
  await page.getByRole('gridcell', { name: '28' }).first().click();
  await expect(departure).toHaveValue('28/12/2026');
  await page.getByTestId('action-submit').click();
  expect(JSON.parse(await page.getByTestId('saved').innerText())).toEqual({
    reference: 'REF-1', note: 'Fragile', mode: 'SEA', port: 'VNHPH', departure: '2026-12-28', terms: 'COLLECT', insured: true, notify: true,
  });
});

for (const kind of ['Dialog', 'Sheet']) {
  test(`a ${kind.toLowerCase()} belongs to its tab`, async ({ page }) => {
    await page.getByRole('button', { name: kind }).click();
    const popup = page.getByRole('dialog');
    await expect(popup).toBeVisible();
    if (kind === 'Dialog') await popup.getByLabel('In the dialog').fill('kept');
    await page.getByTestId('menu-PARTNER').click();
    await expect(page.getByRole('link', { name: 'BLUEOCEAN' })).toBeVisible();
    await expect(popup).toBeHidden();
    // The other tab works, and an Escape in it does not reach the hidden one.
    await page.getByRole('searchbox').fill('blue');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.getByRole('row')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await page.getByTestId('tab-COMPONENTS').click();
    await expect(popup).toBeVisible();
    if (kind === 'Dialog') await expect(popup.getByLabel('In the dialog')).toHaveValue('kept');
    await popup.getByRole('button', { name: 'Close' }).click();
    await expect(popup).toBeHidden();
  });
}

test('a question waits when the user goes back to another tab', async ({ page }) => {
  await page.getByTestId('menu-PARTNER').click();
  await page.getByTestId('tab-COMPONENTS').click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  const question = page.getByRole('alertdialog');
  await expect(question).toBeVisible();
  await page.goBack();
  await expect(question).toBeHidden();
  await page.getByRole('link', { name: 'BLUEOCEAN' }).click();
  await page.getByTestId('tab-COMPONENTS').click();
  await expect(question).toBeVisible();
  await page.getByTestId('action-confirm').click();
  await expect(page.getByText('Deleted.')).toBeVisible();
});
