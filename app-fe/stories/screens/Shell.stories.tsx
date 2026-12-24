import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { BACKEND } from './data';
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

export const TabMenuOpen: Story = {
  play: async ({ canvas }) => {
    await userEvent.pointer({ keys: '[MouseRight]', target: await canvas.findByTestId('tab-HOME') });
    await waitFor(() => expect(screen.getByTestId('action-duplicate')).toBeVisible());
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
