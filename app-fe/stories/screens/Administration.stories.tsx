import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent } from 'storybook/test';
import { ADMINISTRATION } from './administration';
import { refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Administration', component: ScreenInShell, parameters: { ...at('ADM_ORG_OFC'), backend: ADMINISTRATION } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Offices: Story = {};
export const Office: Story = { parameters: at('ADM_ORG_OFC', { open: '2' }) };
export const OfficeInUse: Story = {
  parameters: {
    ...at('ADM_ORG_OFC', { open: '2' }),
    backend: { ...ADMINISTRATION, 'PUT /offices/2': refusal(409, 'officeInUse', 'This office still has active users (3). Move them to another office first.') },
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-edit'));
    await userEvent.click(await canvas.findByTestId('field-active'));
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect(await canvas.findByText(/still has active users/)).toBeVisible();
  },
};

export const PeopleOfAnOffice: Story = {
  parameters: at('ADM_ORG_OFC', { open: '2' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('view-users'));
    await expect(await canvas.findByText('Paul Left')).toBeVisible();
  },
};

export const Users: Story = { parameters: at('ADM_ORG_USR') };
export const NewUser: Story = { parameters: at('ADM_ORG_USR', { open: 'new' }) };
export const User: Story = { parameters: at('ADM_ORG_USR', { open: '2' }) };
export const InactiveUser: Story = { parameters: at('ADM_ORG_USR', { open: '3' }) };
export const LinkShownOnce: Story = {
  parameters: at('ADM_ORG_USR', { open: '2' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-password-link'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await expect(await canvas.findByTestId('one-time-link')).toBeVisible();
  },
};

export const Roles: Story = { parameters: at('ADM_ORG_ROL') };
export const NewRole: Story = { parameters: at('ADM_ORG_ROL_new') };
export const Role: Story = { parameters: at('ADM_ORG_ROL_3') };
export const SystemRole: Story = { parameters: at('ADM_ORG_ROL_2') };
