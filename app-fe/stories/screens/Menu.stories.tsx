import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent } from 'storybook/test';
import { ADMINISTRATION } from './administration';
import { refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Menu', component: ScreenInShell, parameters: { ...at('ADM_MNU_MST'), backend: ADMINISTRATION } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const FAILED = refusal(500, 'internal', 'Something went wrong. Please try again.');

export const MasterMenu: Story = {};
export const MasterMenuUnfolded: Story = {
  play: async ({ canvas }) => {
    for (const code of ['MDM', 'MDM_CMP', 'ADM', 'ADM_ORG']) await userEvent.click(await canvas.findByTestId(`fold-${code}`));
    await expect(await canvas.findByText('Local lists')).toBeVisible();
  },
};
/** An entry beside the tree, to read first. */
export const MasterMenuEntry: Story = { parameters: at('ADM_MNU_MST', { open: 'PROGRAM.MDM_CMP_PTN' }) };
/** The group is chosen in a tree of areas. */
export const MasterMenuEntryEdit: Story = {
  parameters: at('ADM_MNU_MST', { open: 'PROGRAM.MDM_CMP_PTN' }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('action-edit'));
    await userEvent.click(await canvas.findByTestId('field-parentCode'));
    await expect(await screen.findByRole('tree')).toBeVisible();
  },
};
export const MasterMenuLoading: Story = { parameters: { backend: { ...ADMINISTRATION, 'GET /menu': 'never' } } };
export const MasterMenuFailed: Story = { parameters: { backend: { ...ADMINISTRATION, 'GET /menu': FAILED } } };

export const Programs: Story = { parameters: at('ADM_MNU_PGM') };
export const ProgramsNoMatch: Story = { parameters: at('ADM_MNU_PGM', { q: 'zebra' }) };
export const ProgramsFailed: Story = { parameters: { ...at('ADM_MNU_PGM'), backend: { ...ADMINISTRATION, 'GET /programs': FAILED } } };

/** The list of roles again, without the button to add one. */
export const RightsOfRoles: Story = { parameters: at('ADM_MNU_ROL') };
