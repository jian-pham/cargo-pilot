import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { BACKEND, CONTEXT, ok } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Frame', component: ScreenInShell, parameters: { ...at(''), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const MenuOpen: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('area-MDM'));
    await waitFor(() => expect(screen.getByTestId('menu-MDM_CMP_PTN')).toBeVisible());
  },
};

export const AccountMenuOpen: Story = {
  parameters: {
    accounts: [
      { slot: 0, tenant: 'DEMO', loginId: 'anna', displayName: 'Anna Berg', refreshToken: 'story' },
      { slot: 1, tenant: 'NORTH', loginId: 'ben', displayName: 'Ben Okoro', refreshToken: 'story' },
    ],
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('account-menu'));
    await waitFor(() => expect(screen.getByTestId('action-sign-out')).toBeVisible());
  },
};

export const Loading: Story = { parameters: { backend: { ...BACKEND, 'GET /context': 'never' } } };

export const UnknownAddress: Story = { parameters: at('NOTHING') };

export const NotAllowed: Story = { parameters: { ...at('MDM_CMP_PTN'), backend: { ...BACKEND, 'GET /context': ok({ ...CONTEXT, programs: [] }) } } };
