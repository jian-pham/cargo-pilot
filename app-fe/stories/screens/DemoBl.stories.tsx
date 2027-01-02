import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';
import { ok, refusal } from './data';
import { BACKEND, bl, CHARGES, CHOICES, chosen, contextOf, line, TAX } from './demoBls';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Option demo, bill of lading', component: ScreenInShell, parameters: { ...at('ACC_OPR_DBL_1'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

export const List: Story = { parameters: at('ACC_OPR_DBL') };
export const Empty: Story = { parameters: { ...at('ACC_OPR_DBL'), backend: { ...BACKEND, 'GET /demo-bls': ok([], { page: 0, size: 50, total: 0 }) } } };
export const Booking: Story = {};
export const Containers: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('part-containers')); await waitFor(() => expect(canvas.getByText('TCLU1234567')).toBeVisible()); } };
export const Marks: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('part-marks')); await expect(canvas.getByTestId('field-goods')).toBeVisible(); } };
/** Opens the tab, and gives one of its tables and the text of its cells when it is loaded. */
async function freight(canvas: Canvas, table = 'charges') {
  await userEvent.click(await canvas.findByTestId('part-freight'));
  const box: HTMLElement = await canvas.findByTestId(`field-${table}`);
  // The table is a file of its own, which the first story has to fetch.
  await waitFor(() => expect(canvas.getByTestId(`action-add-${table}`)).toBeEnabled(), { timeout: 5000 });
  const cell = (line: number, column: string) => box.querySelector<HTMLElement>(`[data-r="${line}"] [data-col-id="${column}"]`);
  /** The cells of one line, by their columns. A column out of sight is not drawn, so the table is moved on by half its width until it is, and from its end back to its start. */
  const shows = async (line: number, texts: Record<string, string>) => {
    for (const [column, text] of Object.entries(texts)) {
      await waitFor(() => {
        const found = cell(line, column);
        const scroller = box.querySelector('.gn-scroller')!;
        if (!found) scroller.scrollLeft = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1 ? 0 : scroller.scrollLeft + scroller.clientWidth / 2;
        void expect(found?.textContent, `${column} of line ${line}`).toBe(text);
      }, { timeout: 5000 });
    }
  };
  return { box, cell, shows };
}
/** As Ctrl+V does, with what Excel puts on the clipboard. */
function paste(...lines: string[][]) {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', lines.map((cells) => cells.join('\t')).join('\r\n'));
  document.activeElement!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
}
/** Drags the small square at the corner of the cell that is chosen to another cell. */
function fillTo(box: HTMLElement, to: HTMLElement) {
  const { left, top, width, height } = to.getBoundingClientRect();
  const there = { clientX: left + width / 2, clientY: top + height / 2 };
  void fireEvent.mouseDown(box.querySelector('.gn-range-handle')!, { button: 0 });
  void fireEvent.mouseMove(document, there);
  void fireEvent.mouseUp(document, there);
}
const withBill = (more: Parameters<typeof bl>[2]) => ({ backend: { ...BACKEND, 'GET /demo-bls/1': ok(bl(1, 'Delta Freight', more)) } });
const tick = (box: HTMLElement) => userEvent.click(box.querySelector<HTMLElement>('[data-r="0"] [role=checkbox]')!);

export const Freight: Story = {
  play: async ({ canvas }) => {
    const { shows } = await freight(canvas);
    await shows(0, { code: 'OFR', unit: 'CNTR', amount: '1,450.00', exchangeDay: '12/01/2027', localAmount: '1,957.50' });
    await expect(canvas.getByTestId('bl-sums')).toHaveTextContent('465.75 CAD');
  },
};
/** A charge fills in the rest of its line, and one undo takes all of it back. Another unit counts anew. */
export const FreightFilledIn: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(canvas.getByTestId('action-add-charges'));
    await shows(2, { code: '', party: 'Delta Freight', unit: 'BL', term: 'P', currency: 'USD', quantity: '1', exchangeRate: '1.35' });
    await userEvent.keyboard('OFR{Tab}');
    // The 40HC is charged in the first line already.
    const ocean = { code: 'OFR', name: 'Ocean freight', unit: 'CNTR', containerType: '20GP', rate: '1,450', quantity: '1', vatPercent: '0' };
    await shows(2, ocean);
    await userEvent.keyboard('{Control>}z{/Control}');
    await shows(2, { code: '', name: '', unit: 'BL', containerType: '', rate: '' });
    await userEvent.keyboard('{Control>}y{/Control}');
    await shows(2, ocean);
    await shows(2, { unit: 'CNTR' });
    await userEvent.click(cell(2, 'unit')!);
    await userEvent.keyboard('R{Enter}');
    await shows(2, { unit: 'R/T', containerType: '', quantity: '3.125' });
  },
};
/** What the backend worked out goes as soon as its line changes. */
export const FreightChanged: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(cell(0, 'rate')!);
    await userEvent.keyboard('1500{Enter}');
    await shows(0, { rate: '1,500', amount: '', localAmount: '' });
    await shows(1, { amount: '45.00' });
    await userEvent.click(cell(0, 'term')!);
    await userEvent.keyboard('C{Enter}');
    await shows(0, { term: 'C', party: 'Harbour Agents' });
  },
};
/** A cell that is dragged down is copied. The table would count on from a text that ends in a number. */
export const FreightDraggedDown: Story = {
  play: async ({ canvas }) => {
    const { box, cell, shows } = await freight(canvas);
    for (const [column, text] of [['rate', '1,450'], ['exchangeDay', '12/01/2027']] as const) {
      await shows(0, { [column]: text });
      await userEvent.click(cell(0, column)!);
      fillTo(box, cell(1, column)!);
      await shows(1, { [column]: text });
    }
  },
};
/** A code counts as soon as it stands there in full, however the cell is closed. */
export const CodeTypedInFull: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(cell(1, 'code')!);
    await userEvent.keyboard('thc');
    await userEvent.click(cell(0, 'name')!);
    await shows(1, { code: 'THC', name: 'Terminal handling' });
    await userEvent.click(cell(1, 'currency')!);
    await userEvent.keyboard('cad');
    await userEvent.click(canvas.getByTestId('action-charges-usualFor'));
    await shows(1, { currency: 'CAD' });
    await userEvent.keyboard('{Escape}');
    // The list begins with the Belarusian ruble then.
    await userEvent.click(cell(1, 'currency')!);
    await userEvent.keyboard('rub{Enter}');
    await shows(1, { currency: 'RUB' });
  },
};
/** An emptied box empties its cell, unless something was chosen in the list after that. */
export const CodeEmptied: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    const empty = async (column: string, then: string) => {
      await userEvent.dblClick(cell(0, column)!);
      await userEvent.clear(cell(0, column)!.querySelector('input')!);
      await userEvent.keyboard(then);
    };
    await empty('currency', '{ArrowDown}{Enter}');
    await shows(0, { currency: 'UYU' });
    for (const [column, key] of [['currency', '{Enter}'], ['containerType', '{Tab}'], ['code', '{Tab}']] as const) {
      await empty(column, key);
      await shows(0, { [column]: '' });
    }
  },
};
/** The cells of a column that an option hides are filled in too, and undo takes them back with the others. */
export const HiddenCellUndone: Story = {
  parameters: { ...at('ACC_OPR_DBL_new'), backend: { ...BACKEND, 'GET /options/choices': chosen({ 'bl.tax': 'NONE' }), 'GET /demo-bls/options': ok([TAX]) } },
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(canvas.getByTestId('action-add-charges'));
    await userEvent.keyboard('HDL{Tab}');
    await shows(0, { name: 'Handling' });
    await expect(cell(0, 'vatPercent')).toBeNull();
    await userEvent.keyboard('{Control>}z{/Control}');
    await shows(0, { name: '' });
    await userEvent.click(canvas.getByTestId('action-options'));
    await userEvent.click(await canvas.findByTestId('try-bl.tax'));
    await userEvent.click(await screen.findByRole('option', { name: 'VAT' }));
    await shows(0, { vatPercent: '' });
    await userEvent.click(cell(0, 'code')!);
    await userEvent.keyboard('{Control>}y{/Control}');
    await shows(0, { name: 'Handling', vatPercent: '10' });
  },
};
/** The lines below still have another charge when the first one is filled in, so the containers are shared out from the top. */
export const OneChargePastedIntoLines: Story = {
  parameters: withBill({ charges: [line('DOC', 'Documents'), line('OFR', 'Ocean freight', { unit: 'CONTAINER', containerType: '40HC' }), line('OFR', 'Ocean freight', { unit: 'CONTAINER', containerType: '20GP' })] }),
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(cell(0, 'code')!);
    paste(['THC'], ['THC'], ['THC']);
    await shows(0, { code: 'THC', containerType: '40HC', quantity: '1' });
    await shows(1, { code: 'THC', containerType: '20GP', quantity: '1' });
    await shows(2, { code: 'THC', containerType: '', quantity: '' });
  },
};
/** The ticks are no column to paste into. What was pasted is not filled in, also where it is what stood there. */
export const PastedOnTheTicks: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(cell(1, 'code')!);
    await userEvent.keyboard('{ArrowLeft}');
    paste(['THC', 'Documents']);
    await shows(1, { code: 'THC', name: 'Documents', unit: 'CNTR' });
  },
};
/** A rate belongs to its currency, so another currency takes it away, unless both were pasted together. */
export const AnotherCurrency: Story = {
  play: async ({ canvas }) => {
    const { cell, shows } = await freight(canvas);
    await userEvent.click(cell(0, 'currency')!);
    await userEvent.keyboard('CAD{Tab}');
    await shows(0, { currency: 'CAD', exchangeRate: '', exchangeDay: '' });
    await shows(1, { currency: 'USD' });
    await userEvent.click(cell(1, 'currency')!);
    paste(['USD', '99']);
    await shows(1, { rate: '99', exchangeRate: '1.35', exchangeDay: '12/01/2027' });
    await shows(1, { currency: 'USD' });
    await userEvent.click(cell(1, 'currency')!);
    paste(['EUR', '99', '1', '', '10', '1.5', '13/01/2027']);
    await shows(1, { currency: 'EUR', exchangeRate: '1.5', exchangeDay: '13/01/2027' });
  },
};
export const CopyToAgent: Story = {
  play: async ({ canvas }) => {
    const { box } = await freight(canvas);
    const agent = await freight(canvas, 'agentCharges');
    await userEvent.click(canvas.getByTestId('action-charges-copyToAgent'));
    await waitFor(() => expect(screen.getByText('Tick the lines to copy first.')).toBeVisible());
    await userEvent.click(box.querySelector<HTMLElement>('.gn-header [role=checkbox]')!);
    await userEvent.click(canvas.getByTestId('action-charges-copyToAgent'));
    await agent.shows(1, { code: 'OFR', party: 'Harbour Agents', side: 'Debit', containerType: '40HC', rate: '1,450', amount: '' });
    await waitFor(() => expect(screen.getByText('1 line was added. Debit/Credit does not have these charges, so they were left out: DOC.')).toBeVisible());
  },
};
export const CopyToLocal: Story = {
  play: async ({ canvas }) => {
    const agent = await freight(canvas, 'agentCharges');
    const costs = await freight(canvas, 'costs');
    await tick(agent.box);
    await userEvent.click(canvas.getByTestId('action-agentCharges-copyToLocal'));
    await costs.shows(1, { code: 'HDL', party: 'Blue Line', rate: '50', quantity: '1' });
  },
};
/** The second time there is nothing left to add. */
export const DefaultNewTwice: Story = {
  play: async ({ canvas }) => {
    const { box, shows } = await freight(canvas);
    await userEvent.click(canvas.getByTestId('action-charges-usual'));
    await shows(2, { code: 'THC', unit: 'CNTR', containerType: '40HC', quantity: '1', rate: '180', vatPercent: '10' });
    await shows(3, { code: 'HDL', unit: 'BL', containerType: '', quantity: '1' });
    await userEvent.click(canvas.getByTestId('action-charges-usual'));
    await waitFor(() => expect(screen.getByText('Nothing to add: these charges are there already.')).toBeVisible());
    await expect(box.querySelector('[data-r="4"]')).toBeNull();
  },
};
export const DefaultByPartner: Story = {
  play: async ({ canvas }) => {
    const { shows } = await freight(canvas, 'costs');
    await userEvent.click(canvas.getByTestId('action-costs-usualFor'));
    await userEvent.click(await screen.findByTestId('action-costs-usualFor-agent'));
    await shows(1, { code: 'OFR', party: 'Harbour Agents', containerType: '20GP', quantity: '1', rate: '1,200' });
  },
};
/** A space after a name is no other party, in the box and in the lines. */
export const DefaultByPartnerWithSpace: Story = {
  parameters: withBill({ customer: 'Delta Freight ', charges: [line('OFR', 'Ocean freight', { party: 'Delta Freight ' }), line('DOC', 'Documents')] }),
  play: async ({ canvas }) => {
    const { box, shows } = await freight(canvas);
    await userEvent.click(canvas.getByTestId('action-charges-usualFor'));
    await userEvent.click(await screen.findByTestId('action-charges-usualFor-customer'));
    await shows(2, { code: 'THC', party: 'Delta Freight' });
    await shows(3, { code: 'HDL', party: 'Delta Freight' });
    await expect(box.querySelector('[data-r="4"]')).toBeNull();
  },
};
export const Fees: Story = {
  play: async ({ canvas }) => {
    const { shows } = await freight(canvas, 'costs');
    await userEvent.click(canvas.getByTestId('action-costs-truckFee'));
    await shows(1, { code: 'CTF', unit: 'CNTR', containerType: '40HC', quantity: '1', rate: '20' });
    await shows(2, { code: 'CTF', containerType: '20GP', quantity: '1' });
  },
};
/** Without other currencies there is no heading over nothing, and without fees no button for them. */
export const OnlyOwnCurrency: Story = {
  parameters: { backend: { ...BACKEND, 'GET /demo-bls/1': ok(bl(1, 'Delta Freight', { choices: { ...CHOICES, 'bl.currencies': 'OWN', 'bl.fees': 'PORT' } })) } },
  play: async ({ canvas }) => {
    const { box, cell, shows } = await freight(canvas);
    await shows(0, { code: 'OFR', amount: '1,450.00' });
    for (const gone of ['currency', 'exchangeRate', 'exchangeDay', 'localAmount']) await expect(cell(0, gone), gone).toBeNull();
    await expect(within(box).getAllByText('Account receivable')).toHaveLength(1);
    await expect(canvas.getByTestId('action-costs-portFee')).toBeVisible();
    await expect(canvas.queryByTestId('action-costs-truckFee')).toBeNull();
  },
};
export const FreightRefused: Story = {
  parameters: { backend: { ...BACKEND, 'PUT /demo-bls/1': refusal(400, 'validation', 'Some fields are not valid.', [{ name: 'charges[0].quantity', code: 'moreContainers', message: 'The bill has only 1 container of this type.' }]) } },
  play: async ({ canvas }) => {
    const { box, cell, shows } = await freight(canvas);
    await userEvent.click(cell(0, 'quantity')!);
    await userEvent.keyboard('3{Enter}');
    await shows(0, { quantity: '3' });
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await waitFor(() => expect(box).toHaveTextContent('Line 1, Vol.: The bill has only 1 container of this type.'));
    await expect(cell(0, 'quantity')).toHaveClass('gn-cell-invalid');
  },
};
/** What was refused is said until it, or a cell that it depends on, was changed. Other cells of the same line stay wrong. */
export const RefusedAndCorrectedElsewhere: Story = {
  parameters: {
    backend: {
      ...BACKEND, 'PUT /demo-bls/1': refusal(400, 'validation', 'Some fields are not valid.', [
        { name: 'charges[0].name', code: 'invalid', message: 'This name is not allowed.' }, { name: 'charges[0].quantity', code: 'moreContainers', message: 'The bill has only 1 container of this type.' },
        { name: 'charges[0].amount', code: 'invalid', message: 'This is too much.' },
      ]),
    },
  },
  play: async ({ canvas }) => {
    const { box, cell, shows } = await freight(canvas);
    await userEvent.click(cell(0, 'rate')!);
    await userEvent.keyboard('1500{Enter}');
    await shows(0, { rate: '1,500', amount: '' });
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    for (const text of ['Name: This name', 'Vol.: The bill', 'Amount: This is']) await waitFor(() => expect(box).toHaveTextContent(text));
    // The amount was empty already, and there is one of the other type too, so neither cell gets another text.
    await userEvent.click(cell(0, 'party')!);
    await userEvent.keyboard('Eastgate{Enter}');
    await waitFor(() => expect(box).not.toHaveTextContent('This is too much.'));
    await expect(box).toHaveTextContent('The bill has only 1 container of this type.');
    await userEvent.click(cell(0, 'containerType')!);
    await userEvent.keyboard('20GP{Enter}');
    await waitFor(() => expect(box).not.toHaveTextContent('The bill has only 1 container of this type.'));
    await shows(0, { containerType: '20GP', quantity: '1' });
    for (const right of ['quantity', 'amount']) await expect(cell(0, right), right).not.toHaveClass('gn-cell-invalid');
    await expect(box).toHaveTextContent('This name is not allowed.');
    await expect(cell(0, 'name')).toHaveClass('gn-cell-invalid');
  },
};
/** Who may only read still opens every tab. */
export const OnlyToRead: Story = {
  parameters: { backend: { ...BACKEND, 'GET /context': () => ok(contextOf('read')) } },
  play: async ({ canvas }) => {
    // Pressed by the browser: `userEvent` takes all that stands in a disabled fieldset for disabled, and a browser only buttons and boxes.
    (await canvas.findByTestId('part-freight')).click();
    await waitFor(() => expect(canvas.getAllByText('Ocean freight')[0]).toBeVisible(), { timeout: 5000 });
    await expect(canvas.queryByTestId('action-submit')).toBeNull();
    for (const name of ['add-charges', 'charges-copyToAgent', 'costs-usual', 'costs-truckFee']) await expect(canvas.getByTestId(`action-${name}`), name).toBeDisabled();
    canvas.getByTestId('action-charges-height').click();
    await waitFor(() => expect(canvas.getByTestId('action-charges-height')).toHaveAccessibleName('Show fewer rows'));
  },
};
/** A paste into a table that is only read adds no lines to it. */
export const PastedWhereOnlyRead: Story = {
  parameters: { backend: { ...BACKEND, 'GET /context': () => ok(contextOf('read')) } },
  play: async ({ canvas }) => {
    (await canvas.findByTestId('part-freight')).click();
    const box: HTMLElement = await canvas.findByTestId('field-charges');
    await waitFor(() => expect(box.querySelector('[data-r="1"] [data-col-id="code"]')).toHaveTextContent('DOC'), { timeout: 5000 });
    void fireEvent.mouseDown(box.querySelector('[data-r="1"] [data-col-id="code"]')!, { button: 0 });
    void fireEvent.mouseUp(document);
    await expect(box).toContainElement(document.activeElement as HTMLElement);
    paste(['THC'], ['THC'], ['THC']);
    await new Promise((later) => setTimeout(later, 200));
    await expect(box.querySelector('[data-r="2"]')).toBeNull();
  },
};
/** No form, no table and nothing to save, whatever the answer was that did not come. */
async function noForm(canvas: Canvas) {
  await waitFor(() => expect(canvas.getByTestId('read-failed')).toBeVisible());
  for (const gone of ['action-submit', 'field-customer', 'part-freight']) await expect(canvas.queryByTestId(gone), gone).toBeNull();
}
/** Of the story that is open: it starts with a backend that fails, and one that works is asked by "Try again". */
let fails = true;
const until = (answer: ReturnType<typeof ok>) => () => (fails ? refusal(500, 'unexpected', 'Something went wrong. Please try again.') : answer);
const askedAgain: Story['play'] = async ({ canvas }) => {
  fails = true;
  await noForm(canvas);
  fails = false;
  await userEvent.click(canvas.getByTestId('action-retry'));
  await waitFor(() => expect(canvas.getByTestId('field-customer')).toBeVisible());
};
/** A screen needs the charges as it needs the settings. Who may only read can ask again too. */
export const ChargesAskedAgain: Story = {
  parameters: { backend: { ...BACKEND, 'GET /context': () => ok(contextOf('read')), 'GET /demo-bls/charges': until(ok(CHARGES)) } },
  beforeEach: () => { fails = true; }, play: askedAgain,
};
export const SettingsAskedAgain: Story = { parameters: { backend: { ...BACKEND, 'GET /options/choices': until(ok(CHOICES)) } }, beforeEach: () => { fails = true; }, play: askedAgain };

/** The demo of a gate that is broken on purpose. */
async function broken(canvas: Canvas, fault: string) {
  await userEvent.click(await canvas.findByTestId('action-options'));
  await userEvent.click(await canvas.findByTestId(`break-${fault}`));
}
const brokenGate = (fault: string, address = 'ACC_OPR_DBL_new'): Story => ({
  parameters: at(address),
  play: async ({ canvas }) => {
    await canvas.findByTestId('field-customer');
    await broken(canvas, fault);
    await noForm(canvas);
    await userEvent.click(canvas.getByTestId('action-retry'));
    await noForm(canvas);
    await userEvent.click(canvas.getByTestId('break-none'));
    await waitFor(() => expect(canvas.getByTestId('field-customer')).toBeVisible());
    await expect(canvas.getByTestId('action-submit')).toBeEnabled();
  },
});
export const BrokenSettings: Story = brokenGate('settings');
export const BrokenOption: Story = brokenGate('option');
export const BrokenCharges: Story = brokenGate('charges', 'ACC_OPR_DBL_1');
/** The header of the save as the backend would read it is for E2E. Here: the form is drawn by the old limit, a refusal is counted, and the new settings are taken. */
export const BrokenOldSettings: Story = {
  parameters: { backend: { ...BACKEND, 'PUT /demo-bls/1': refusal(409, 'settingsChanged', 'The settings of your company changed while this was open.') } },
  play: async ({ canvas }) => {
    await broken(canvas, 'old');
    const packages = await canvas.findByTestId('field-packages');
    await userEvent.clear(packages);
    await userEvent.type(packages, '1500');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await waitFor(() => expect(canvas.getByTestId('bl-count')).toHaveTextContent('Bills in the database: 2. Before this try: 2. Nothing was saved.'));
    await userEvent.click(await canvas.findByTestId('action-load-settings'));
    await waitFor(() => expect(canvas.getByText(/The new settings of your company are loaded/)).toBeVisible());
    await userEvent.click(canvas.getByTestId('action-submit'));
    await waitFor(() => expect(canvas.getByTestId('field-packages')).toHaveAccessibleDescription('Must be at most 1,000.'));
  },
};
const NOW = Date.now;
/** The charges that an earlier form loaded are six minutes old, and asking for them again fails: they are no answer to a form that opens now. */
export const ChargesTooOld: Story = {
  parameters: { backend: { ...BACKEND, 'GET /demo-bls/charges': () => (fails ? refusal(500, 'unexpected', 'Something went wrong. Please try again.') : ok(CHARGES)) } },
  beforeEach: () => { fails = false; return () => { Date.now = NOW; }; },
  play: async ({ canvas }) => {
    await canvas.findByTestId('field-customer');
    await broken(canvas, 'settings');
    await noForm(canvas);
    fails = true;
    // No `spyOn`: Storybook notes each call of a spy, with the time.
    Date.now = () => NOW() + 6 * 60_000;
    await userEvent.click(canvas.getByTestId('break-none'));
    await noForm(canvas);
    fails = false;
    await userEvent.click(canvas.getByTestId('action-retry'));
    await waitFor(() => expect(canvas.getByTestId('field-customer')).toBeVisible());
  },
};
/** What the backend answers to a save that no screen made. */
export const SavedPastTheScreen: Story = {
  parameters: { backend: { ...BACKEND, 'POST /demo-bls': refusal(409, 'settingsMissing', 'Nothing was saved: the settings of this screen were not loaded. Open it again.') } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-options'));
    await waitFor(() => expect(canvas.getByTestId('bl-count')).toHaveTextContent('Bills in the database: 2.'));
    await userEvent.click(canvas.getByTestId('action-save-past'));
    await waitFor(() => expect(canvas.getByTestId('past-answer')).toHaveTextContent('409Nothing was saved'));
    await waitFor(() => expect(canvas.getByTestId('bl-count')).toHaveTextContent('Before this try: 2. Nothing was saved.'));
  },
};
/** How many bills the backend of the story counts, or that it never says. */
let counted = 2;
const COUNTING = { ...BACKEND, 'GET /demo-bls': () => (counted < 0 ? 'never' as const : ok([], { page: 0, size: 1, total: counted })) };
const counting = (backend: typeof BACKEND, play: (canvas: Canvas, says: (text: string) => Promise<void>) => Promise<void>, address = 'ACC_OPR_DBL_1'): Story => ({
  parameters: { ...at(address), backend: { ...COUNTING, ...backend } },
  beforeEach: () => { counted = 2; },
  play: async ({ canvas }) => {
    const says = (text: string) => waitFor(() => expect(canvas.getByTestId('bl-count').textContent).toBe(text));
    await canvas.findByTestId('field-customer');
    await userEvent.click(canvas.getByTestId('action-options'));
    await says('Bills in the database: 2.');
    await play(canvas, says);
  },
});
async function saveChange(canvas: Canvas) {
  await userEvent.type(canvas.getByTestId('field-agent'), ' Ltd');
  await userEvent.click(canvas.getByTestId('action-submit'));
  await userEvent.click(await screen.findByTestId('action-confirm'));
}
/** The change may have been written, and the number of bills cannot tell. */
export const CountedWithoutAnswer: Story = counting({ 'PUT /demo-bls/1': 'offline' }, async (canvas, says) => {
  await saveChange(canvas);
  await says('Bills in the database: 2. Before this try: 2. There was no clear answer, so it may have been saved. Look at it in the list.');
});
/** Somebody else added one meanwhile. This screen only changed one, and does not take it for its own. Another fault then starts the line anew. */
export const CountedWithThoseOfOthers: Story = counting({ 'PUT /demo-bls/1': ok(bl(1, 'Delta Freight', { version: 1 })) }, async (canvas, says) => {
  counted = 3;
  await saveChange(canvas);
  await says('Bills in the database: 3. Before this try: 2. The number does not fit the answer. Look at the list: somebody else may have saved or deleted a bill.');
  await saveChange(canvas);
  await says('Bills in the database: 3. Before this try: 3. The bill was changed, and none was added.');
  await userEvent.click(canvas.getByTestId('break-settings'));
  await says('Bills in the database: 3.');
});
/** Until the new number is there, that of the try before says nothing. */
export const CountedSlowly: Story = counting({ 'POST /demo-bls': refusal(409, 'settingsMissing', 'Nothing was saved.') }, async (canvas, says) => {
  await userEvent.click(canvas.getByTestId('action-save-past'));
  await says('Bills in the database: 2. Before this try: 2. Nothing was saved.');
  counted = -1;
  await userEvent.click(canvas.getByTestId('action-save-past'));
  await says('');
});
/** The form that waits for its answer stays, or nobody would hear of the bill that was saved. */
export const NoOtherFaultWhileSaving: Story = counting({ 'PUT /demo-bls/1': 'never' }, async (canvas) => {
  await saveChange(canvas);
  await waitFor(() => expect(canvas.getByTestId('break-settings')).toHaveAttribute('aria-disabled', 'true'));
  await expect(canvas.getByTestId('action-save-past')).toBeDisabled();
  await userEvent.click(canvas.getByTestId('break-settings'), { pointerEventsCheck: 0 });
  await expect(canvas.getByTestId('field-customer')).toBeVisible();
});
export const New: Story = { parameters: at('ACC_OPR_DBL_new') };
export const NothingFilledIn: Story = {
  parameters: at('ACC_OPR_DBL_new'),
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('action-submit')); await expect(await canvas.findByTestId('field-customer')).toHaveAccessibleDescription('Required'); },
};
export const OfAnotherCompany: Story = {
  parameters: { ...at('ACC_OPR_DBL_new'), backend: { ...BACKEND, 'GET /options/choices': chosen({ 'bl.number': 'GIVEN', 'bl.totals': 'CONTAINERS', 'bl.parts': 'SHORT' }) } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId('cargo-sums')).toBeVisible());
    for (const gone of ['field-number', 'field-packages', 'part-marks']) await expect(canvas.queryByTestId(gone)).toBeNull();
  },
};
export const Refused: Story = {
  parameters: { backend: { ...BACKEND, 'PUT /demo-bls/1': refusal(400, 'validation', 'Some fields are not valid.', [{ name: 'containers[0].weightKg', code: 'invalid', message: 'This is too heavy.' }]) } },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-agent'), ' Ltd');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await waitFor(() => expect(canvas.getByTestId('field-containers')).toHaveTextContent('Line 1, Weight (kg): This is too heavy.'));
  },
};
/** Every kind of thing that options do to a form, at once. */
export const LimitsLocksAndFirstValues: Story = {
  parameters: { ...at('ACC_OPR_DBL_new'), backend: { ...BACKEND, 'GET /options/choices': chosen({ 'bl.parties': 'SAME', 'bl.kind': 'NO_ORIGINAL', 'bl.most-packages': '20' }) } },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-customer'), 'Delta');
    await expect(canvas.getByTestId('field-shipper')).toHaveValue('Delta');
    await expect(canvas.getByTestId('field-shipper')).toBeDisabled();
    await waitFor(() => expect(canvas.getByTestId('field-kind')).toHaveTextContent('Sea waybill'));
    await userEvent.type(canvas.getByTestId('field-packages'), '21');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await waitFor(() => expect(canvas.getByTestId('field-packages')).toHaveAccessibleDescription('Must be at most 20.'));
  },
};
export const NeverDeleted: Story = {
  parameters: { backend: { ...BACKEND, 'GET /demo-bls/1': ok(bl(1, 'Delta Freight', { choices: { ...CHOICES, 'bl.delete': 'NEVER' } })) } },
  play: async ({ canvas }) => { await waitFor(() => expect(canvas.getByTestId('action-new')).toBeVisible()); await expect(canvas.queryByTestId('action-delete')).toBeNull(); },
};
/** An option that this version of the screen needs and the backend does not know. A function, because Storybook would merge an object into the usual answer. */
export const OptionNotKnown: Story = {
  parameters: { ...at('ACC_OPR_DBL_new'), backend: { ...BACKEND, 'GET /options/choices': () => ok({ 'bl.tax': 'VAT' }) } },
  play: async ({ canvas }) => { await waitFor(() => expect(canvas.getByTestId('read-failed')).toBeVisible()); await expect(canvas.queryByTestId('action-submit')).toBeNull(); },
};
/** The user may not have been warned. Once the new settings are there, it can be deleted. */
export const DeletionRefused: Story = {
  parameters: { backend: { ...BACKEND, 'DELETE /demo-bls/1?version=0': refusal(409, 'settingsChanged', 'The settings of your company changed while this was open.') } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-delete'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await userEvent.click(await canvas.findByTestId('action-load-settings'));
    await waitFor(() => expect(canvas.getByText(/The new settings of your company are loaded/)).toBeVisible());
    await expect(canvas.queryByText('The settings of your company changed while this was open.')).toBeNull();
    await expect(canvas.getByTestId('action-delete')).toBeEnabled();
  },
};
export const SettingsChanged: Story = {
  parameters: { backend: { ...BACKEND, 'PUT /demo-bls/1': refusal(409, 'settingsChanged', 'The settings of your company changed while this was open.') } },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-agent'), ' Ltd');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await userEvent.click(await canvas.findByTestId('action-load-settings'));
    await waitFor(() => expect(canvas.getByText(/The new settings of your company are loaded/)).toBeVisible());
    await expect(canvas.getByTestId('field-agent')).toHaveValue('Harbour Agents Ltd');
  },
};
