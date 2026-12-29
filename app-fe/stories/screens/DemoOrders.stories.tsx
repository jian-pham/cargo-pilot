import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { refusal } from './data';
import { BACKEND, chosen } from './demoOrders';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Option demo', component: ScreenInShell, parameters: { ...at('ACC_OPR_DFM'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = {};
export const FormOfAnotherCompany: Story = {
  parameters: { backend: { ...BACKEND, 'GET /options/choices': chosen({ 'demo.tax': 'NONE', 'demo.currency': 'ANY', 'demo.place': 'PORT', 'demo.number': 'GIVEN', 'demo.summary': 'OFF' }) } },
  play: async ({ canvas }) => { await expect(await canvas.findByTestId('field-port')).toBeVisible(); await expect(canvas.queryByTestId('field-taxNumber')).toBeNull(); },
};
export const NothingFilledIn: Story = {
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('action-submit')); await expect(await canvas.findByTestId('field-taxNumber')).toHaveAccessibleDescription('Required'); },
};
export const ChoicesNotLoaded: Story = { parameters: { backend: { ...BACKEND, 'GET /options/choices': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } } };
export const FormAndGrid: Story = { parameters: at('ACC_OPR_DFG') };
export const Grid: Story = { parameters: at('ACC_OPR_DGR') };
export const GridWithFewColumns: Story = { parameters: { ...at('ACC_OPR_DGR'), backend: { ...BACKEND, 'GET /options/choices': chosen({ 'demo.columns': 'SHORT' }) } } };
