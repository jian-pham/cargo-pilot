import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { ok, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';
import { BACKEND, READER } from './trialBills';

const meta = { title: 'Trial bill', component: ScreenInShell, parameters: { ...at('ACC_OPR_TRL'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;
const click = async (canvas: { findByTestId: (id: string) => Promise<HTMLElement> }, id: string) => userEvent.click(await canvas.findByTestId(id));

export const List: Story = {};
export const Empty: Story = { parameters: { backend: { ...BACKEND, 'GET /trial-bills': ok([], { page: 0, size: 50, total: 0 }) } } };
export const Failed: Story = { parameters: { backend: { ...BACKEND, 'GET /trial-bills': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } } };
export const Existing: Story = { parameters: at('ACC_OPR_TRL', { open: '2' }) };
export const ReadOnly: Story = { parameters: { ...at('ACC_OPR_TRL', { open: '2' }), backend: { ...BACKEND, 'GET /context': READER } } };
export const Editing: Story = {
  parameters: at('ACC_OPR_TRL', { open: '2' }),
  play: async ({ canvas }) => { await click(canvas, 'action-edit'); await expect(await canvas.findByTestId('vat-worked-out')).toBeVisible(); },
};
export const New: Story = { parameters: at('ACC_OPR_TRL', { open: 'new' }) };
export const NewWithVatByHand: Story = {
  parameters: { ...at('ACC_OPR_TRL', { open: 'new' }), backend: { ...BACKEND, 'GET /trial-bills/start': ok({ vatWay: 'BY_HAND', rateDateFrom: 'DEPARTURE_DATE', localCurrency: 'CAD' }) } },
  play: async ({ canvas }) => { await expect(await canvas.findByTestId('field-vat')).toBeVisible(); await expect(canvas.queryByTestId('vat-worked-out')).toBeNull(); },
};
export const NothingFilledIn: Story = {
  parameters: at('ACC_OPR_TRL', { open: 'new' }),
  play: async ({ canvas }) => { await click(canvas, 'action-submit'); await expect(await canvas.findByText('Line 1, Amount: Required')).toBeVisible(); },
};
export const LineRefused: Story = {
  parameters: { ...at('ACC_OPR_TRL', { open: '2' }), backend: { ...BACKEND, 'PUT /trial-bills/2': refusal(400, 'validation', 'Some fields are invalid.', [{ name: 'lines[1].amount', code: 'decimals', message: 'At most 0 decimals in this currency.' }]) } },
  play: async ({ canvas }) => {
    for (const id of ['action-edit', 'action-submit', 'action-confirm']) await click(canvas, id);
    await expect(await canvas.findByText('Line 2, Amount: At most 0 decimals in this currency.')).toBeVisible();
  },
};
