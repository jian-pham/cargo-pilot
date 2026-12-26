import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { BACKEND, ok, READER, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Partner/Panel', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN', { open: '2' }), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const change = async (canvas: { findByTestId: (id: string) => Promise<HTMLElement> }, field: string, text: string) => {
  await userEvent.click(await canvas.findByTestId('action-edit'));
  await userEvent.type(await canvas.findByTestId(field), text);
  await userEvent.click(await canvas.findByTestId('action-submit'));
  await userEvent.click(await canvas.findByTestId('action-confirm'));
};

export const New: Story = { parameters: at('MDM_CMP_PTN', { open: 'new' }) };
export const Existing: Story = {};
export const Editing: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('action-edit')); await expect(await canvas.findByTestId('field-name')).toBeVisible(); } };
export const History: Story = { play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('view-history')); await expect(await canvas.findByTestId('history')).toBeVisible(); } };
export const ReadOnly: Story = { parameters: { backend: { ...BACKEND, 'GET /context': ok(READER) } } };
export const Loading: Story = { parameters: { backend: { ...BACKEND, 'GET /partners/2': 'never' } } };
export const NotFound: Story = { parameters: { backend: { ...BACKEND, 'GET /partners/2': refusal(404, 'notFound', 'This record does not exist.') } } };

export const RequiredFields: Story = {
  parameters: at('MDM_CMP_PTN', { open: 'new' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-submit'));
    await expect((await canvas.findAllByRole('alert')).length).toBe(2);
  },
};

export const Saved: Story = {
  play: async ({ canvas }) => {
    await change(canvas, 'field-name', ' (Hanoi)');
    await expect(await canvas.findByText('Saved.')).toBeVisible();
  },
};

export const RefusedByBackend: Story = {
  parameters: {
    backend: { ...BACKEND, 'PUT /partners/2': refusal(409, 'duplicateCode', 'Another partner has this code.', [{ name: 'code', code: 'duplicate', message: 'This code is taken.' }]) },
  },
  play: async ({ canvas }) => {
    await change(canvas, 'field-code', '1');
    await expect(await canvas.findByText('This code is taken.')).toBeVisible();
  },
};
