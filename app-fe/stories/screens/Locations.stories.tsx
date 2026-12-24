import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent } from 'storybook/test';
import { ok, refusal } from './data';
import { BACKEND, READER } from './locations';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Location', component: ScreenInShell, parameters: { ...at('MDM_LOC_LCN'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = {};
export const Filtered: Story = { parameters: at('MDM_LOC_LCN', { kind: 'SEAPORT', active: 'true' }) };
export const NoMatch: Story = { parameters: at('MDM_LOC_LCN', { q: 'zebra' }) };
export const Empty: Story = { parameters: { backend: { ...BACKEND, 'GET /locations': ok([], { page: 0, size: 50, total: 0 }) } } };
export const ReadOnly: Story = { parameters: { ...at('MDM_LOC_LCN', { open: '2' }), backend: { ...BACKEND, 'GET /context': READER } } };
export const Loading: Story = { parameters: { backend: { ...BACKEND, 'GET /locations': 'never' } } };
export const Failed: Story = { parameters: { backend: { ...BACKEND, 'GET /locations': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } } };

export const Existing: Story = { parameters: at('MDM_LOC_LCN', { open: '2' }) };
export const NotFound: Story = {
  parameters: { ...at('MDM_LOC_LCN', { open: '2' }), backend: { ...BACKEND, 'GET /locations/2': refusal(404, 'notFound', 'This record does not exist.') } },
};
export const Editing: Story = {
  parameters: at('MDM_LOC_LCN', { open: '2' }),
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByTestId('action-edit')); await expect(await canvas.findByTestId('field-name')).toBeVisible(); },
};
export const New: Story = {
  parameters: at('MDM_LOC_LCN', { open: 'new' }),
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-code'), 'VNDAD');
    await expect(await canvas.findByTestId('field-country')).toHaveValue('Vietnam (VN)');
    await expect(await canvas.findByTestId('field-country')).toBeDisabled();
  },
};
export const NewOwnPlace: Story = {
  parameters: at('MDM_LOC_LCN', { open: 'new' }),
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-code'), 'X-DEPOT2');
    await expect(await canvas.findByTestId('field-kinds-INLAND')).toBeChecked();
    await expect(canvas.queryByTestId('field-kinds-SEAPORT')).toBeNull();
  },
};
export const WrongFields: Story = {
  parameters: at('MDM_LOC_LCN', { open: 'new' }),
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-code'), 'HAIPHONG');
    await userEvent.click(await canvas.findByTestId('action-submit'));
    await expect(await canvas.findByText(/Two letters of the country/)).toBeVisible();
  },
};
