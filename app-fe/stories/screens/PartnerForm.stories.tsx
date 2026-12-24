import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { BACKEND, ok, READER, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Partner/Form', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN_2'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const New: Story = { parameters: at('MDM_CMP_PTN_new') };
export const Existing: Story = {};
export const ReadOnly: Story = { parameters: { backend: { ...BACKEND, 'GET /context': ok(READER) } } };
export const Loading: Story = { parameters: { backend: { ...BACKEND, 'GET /partners/2': 'never' } } };
export const NotFound: Story = { parameters: { backend: { ...BACKEND, 'GET /partners/2': refusal(404, 'notFound', 'This record does not exist.') } } };

export const RequiredFields: Story = {
  parameters: at('MDM_CMP_PTN_new'),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-submit'));
    await expect((await canvas.findAllByRole('alert')).length).toBe(2);
  },
};

export const Saved: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-name'), ' (Hanoi)');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect(await canvas.findByText('Delta Freight Forwarding JSC (Hanoi)')).toBeVisible();
  },
};

export const RefusedByBackend: Story = {
  parameters: {
    backend: {
      ...BACKEND,
      'PUT /partners/2': refusal(409, 'duplicateCode', 'Another partner has this code.', [{ name: 'code', code: 'duplicate', message: 'This code is taken.' }]),
    },
  },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-code'), '1');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect(await canvas.findByText('This code is taken.')).toBeVisible();
  },
};
