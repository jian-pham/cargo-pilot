import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { refusal } from './data';
import { BACKEND, chosen } from './demoOrders';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Option demo', component: ScreenInShell, parameters: { ...at('ACC_OPR_DFM'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

/** The form shows only what it saved itself, so every state is reached from a new order. */
async function saveOne(canvas: Canvas) {
  for (const [name, text] of Object.entries({ number: 'DEMO-3', customer: 'Delta Freight', taxNumber: 'AAA010101AAA', 'lines[0].description': 'Ocean freight', 'lines[0].amount': '1000', 'lines[0].vatPercent': '16' })) {
    await userEvent.type(await canvas.findByTestId(`field-${name}`), text.replaceAll('[', '[['));
  }
  await userEvent.click(await canvas.findByTestId('action-submit'));
  await userEvent.click(await screen.findByTestId('action-confirm'));
  await waitFor(() => expect(canvas.getByTestId('order-actions')).toHaveTextContent('Draft'));
}
/** Presses a button of the order and says yes. */
async function act(canvas: Canvas, action: string, state: string) {
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  await userEvent.click(await canvas.findByTestId(`action-${action}-order`));
  await userEvent.click(await screen.findByTestId('action-confirm'));
  await waitFor(() => expect(canvas.getByTestId('order-actions')).toHaveTextContent(state));
}

export const Form: Story = {};
export const FormOfAnotherCompany: Story = {
  parameters: { backend: { ...BACKEND, 'GET /options/choices': chosen({ 'demo.tax': 'NONE', 'demo.currency': 'ANY', 'demo.place': 'PORT', 'demo.number': 'GIVEN', 'demo.summary': 'OFF' }) } },
  play: async ({ canvas }) => { await waitFor(() => expect(canvas.getByTestId('field-port')).toBeVisible()); await expect(canvas.queryByTestId('field-taxNumber')).toBeNull(); },
};
export const NothingFilledIn: Story = {
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('action-submit')); await expect(await canvas.findByTestId('field-taxNumber')).toHaveAccessibleDescription('Required'); },
};
export const ChoicesNotLoaded: Story = { parameters: { backend: { ...BACKEND, 'GET /options/choices': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } } };
export const Draft: Story = { play: async ({ canvas }) => { await saveOne(canvas); await expect(canvas.getByTestId('action-issue-order')).toBeDisabled(); } };
export const NotSavedYet: Story = {
  play: async ({ canvas }) => { await saveOne(canvas); await userEvent.type(canvas.getByTestId('field-note'), 'Call first'); await expect(canvas.getByTestId('action-confirm-order')).toBeDisabled(); },
};
export const Issued: Story = {
  play: async ({ canvas }) => {
    await saveOne(canvas);
    await act(canvas, 'confirm', 'Confirmed');
    await act(canvas, 'issue', 'Issued');
    await expect(canvas.getByTestId('invoice-number')).toHaveTextContent('INV-00001');
    await expect(canvas.getByTestId('field-customer')).toBeDisabled();
    for (const gone of ['action-submit', 'action-delete']) await expect(canvas.queryByTestId(gone)).toBeNull();
  },
};
export const Cancelled: Story = {
  play: async ({ canvas }) => { await Issued.play!({ canvas } as Parameters<NonNullable<Story['play']>>[0]); await act(canvas, 'cancel', 'Cancelled'); await expect(canvas.queryByTestId('action-cancel-order')).toBeNull(); },
};
export const ActionRefused: Story = {
  parameters: { backend: { ...BACKEND, 'POST /demo-orders/3/confirm?version=0': refusal(400, 'validation', 'Some fields are not valid.', [{ name: 'state', code: 'wrongState', message: 'The order was cancelled meanwhile.' }]) } },
  play: async ({ canvas }) => { await saveOne(canvas); await act(canvas, 'confirm', 'Draft'); await expect(await canvas.findByText('State: The order was cancelled meanwhile.')).toBeVisible(); },
};
export const FormAndGrid: Story = { parameters: at('ACC_OPR_DFG') };
export const Grid: Story = { parameters: at('ACC_OPR_DGR') };
export const GridWithFewColumns: Story = { parameters: { ...at('ACC_OPR_DGR'), backend: { ...BACKEND, 'GET /options/choices': chosen({ 'demo.columns': 'SHORT' }) } } };
