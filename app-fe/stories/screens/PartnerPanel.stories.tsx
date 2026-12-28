import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { BACKEND, COLUMNS, ok, READER, refusal } from './data';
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

const ofCompany = { 'GET /settings/MDM_CMP_PTN': ok({ ...COLUMNS, values: { 'field.taxId.use': 'required', 'field.email.use': 'hidden' } }) };
export const FieldsOfTheCompany: Story = {
  parameters: { ...at('MDM_CMP_PTN', { open: 'new' }), backend: { ...BACKEND, ...ofCompany } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-submit'));
    await expect((await canvas.findAllByRole('alert')).length).toBe(3);
    await expect(canvas.queryByTestId('field-email')).toBeNull();
  },
};
/** Nobody could see why, if the message stood only at the field. */
export const HiddenFieldRefused: Story = {
  parameters: { backend: { ...BACKEND, ...ofCompany, 'PUT /partners/2': refusal(400, 'validation', 'Some fields are not right.', [{ name: 'email', code: 'rule:1', message: 'An email is needed.' }]) } },
  play: async ({ canvas }) => {
    await change(canvas, 'field-name', ' (Hanoi)');
    await expect(await canvas.findByText('Email: An email is needed.')).toBeVisible();
  },
};
export const FieldsNotLoaded: Story = {
  parameters: { ...at('MDM_CMP_PTN', { open: 'new' }), backend: { ...BACKEND, 'GET /settings/MDM_CMP_PTN': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText(/You see the usual fields/)).toBeVisible(), { timeout: 5000 });
    await expect(canvas.getByTestId('field-email')).toBeVisible();
  },
};

/** What the record had when the form opened stays to be chosen, and no other inactive one. */
export const InactiveGroup: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('Old group', { selector: 'dd' })).toBeVisible());
    await userEvent.click(await canvas.findByTestId('action-edit'));
    const group = await canvas.findByTestId('field-partnerGroup');
    await expect(group).toHaveValue('Old group');
    await userEvent.click(group);
    await waitFor(() => expect(screen.getAllByRole('option').map((one) => one.textContent)).toEqual(['Overseas agent', 'Key customer', 'Old group']));
  },
};
export const GroupHidden: Story = {
  parameters: { backend: { ...BACKEND, 'GET /settings/MDM_CMP_PTN': ok({ ...COLUMNS, values: { 'field.partnerGroup.use': 'hidden' } }) } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-edit'));
    await expect(await canvas.findByTestId('field-name')).toBeVisible();
    await expect(canvas.queryByTestId('field-partnerGroup')).toBeNull();
    await expect(canvas.queryByTestId('filter-partnerGroup')).toBeNull();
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
