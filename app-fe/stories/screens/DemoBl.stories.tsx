import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { ok, refusal } from './data';
import { BACKEND, bl, CHOICES, chosen, contextOf } from './demoBls';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Option demo, bill of lading', component: ScreenInShell, parameters: { ...at('ACC_OPR_DBL_1'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = { parameters: at('ACC_OPR_DBL') };
export const Empty: Story = { parameters: { ...at('ACC_OPR_DBL'), backend: { ...BACKEND, 'GET /demo-bls': ok([], { page: 0, size: 50, total: 0 }) } } };
export const Booking: Story = {};
export const Containers: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('part-containers')); await waitFor(() => expect(canvas.getByText('TCLU1234567')).toBeVisible()); } };
export const Marks: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('part-marks')); await expect(canvas.getByTestId('field-goods')).toBeVisible(); } };
export const Freight: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('part-freight')); await expect(canvas.getByTestId('bl-sums')).toHaveTextContent('300.00 CAD'); } };
/** Who may only read still opens every tab. */
export const OnlyToRead: Story = {
  parameters: { backend: { ...BACKEND, 'GET /context': () => ok(contextOf('read')) } },
  play: async ({ canvas }) => {
    // Pressed by the browser: `userEvent` takes all that stands in a disabled fieldset for disabled, and a browser only buttons and boxes.
    (await canvas.findByTestId('part-freight')).click();
    await waitFor(() => expect(canvas.getByText('Ocean freight')).toBeVisible());
    await expect(canvas.queryByTestId('action-submit')).toBeNull();
    await expect(canvas.getByTestId('action-add-charges')).toBeDisabled();
  },
};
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
export const ChoicesNotLoaded: Story = {
  parameters: { ...at('ACC_OPR_DBL_new'), backend: { ...BACKEND, 'GET /options/choices': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } },
  play: async ({ canvas }) => { await waitFor(() => expect(canvas.getByTestId('read-failed')).toBeVisible()); await expect(canvas.queryByTestId('action-submit')).toBeNull(); },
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
