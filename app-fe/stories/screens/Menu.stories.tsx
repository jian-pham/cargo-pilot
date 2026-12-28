import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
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
    // What a level holds is waited for: the grid draws the rows below it anew, and a click on an old one is lost.
    for (const [code, below] of [['MDM', 'Local lists'], ['MDM_CMP', 'Partners'], ['ADM', 'Organisation'], ['ADM_ORG', 'Offices']] as const) {
      await userEvent.click(await canvas.findByTestId(`fold-${code}`));
      await expect(await canvas.findByText(below)).toBeVisible();
    }
  },
};
/** An entry beside the tree, to read first. */
export const MasterMenuEntry: Story = { parameters: at('ADM_MNU_MST', { open: 'PROGRAM.MDM_CMP_PTN' }) };
const cellOf = (canvasElement: HTMLElement, row: string, column: string) => canvasElement.querySelector<HTMLElement>(`[data-row-id="${row}"] [data-col-id="${column}"]`)!;
/** The group of a screen is chosen in its cell, in a tree of areas. */
export const MasterMenuEntryEdit: Story = {
  play: async ({ canvas, canvasElement }) => {
    for (const code of ['MDM', 'MDM_CMP']) await userEvent.click(await canvas.findByTestId(`fold-${code}`));
    await waitFor(() => expect(cellOf(canvasElement, 'PROGRAM:MDM_CMP_PTN', 'parentCode')).toBeVisible());
    await userEvent.dblClick(cellOf(canvasElement, 'PROGRAM:MDM_CMP_PTN', 'parentCode'));
    await expect(await screen.findByRole('tree')).toBeVisible();
  },
};
/** A new area and a hidden one wait to be saved together. The changed row stays in sight, and what saves at once rests. */
export const MasterMenuUnsaved: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByTestId('shown-MDM'));
    await expect(await canvas.findByTestId('shown-MDM')).not.toBeChecked();
    await userEvent.click(await canvas.findByTestId('action-new'));
    await expect(await canvas.findByTestId('action-table-save')).toHaveTextContent('Save (2)');
  },
};
export const MasterMenuLoading: Story = { parameters: { backend: { ...ADMINISTRATION, 'GET /menu': 'never' } } };
export const MasterMenuFailed: Story = { parameters: { backend: { ...ADMINISTRATION, 'GET /menu': FAILED } } };

export const Programs: Story = { parameters: at('ADM_MNU_PGM') };
export const ProgramsNoMatch: Story = { parameters: at('ADM_MNU_PGM', { q: 'zebra' }) };
export const ProgramsFailed: Story = { parameters: { ...at('ADM_MNU_PGM'), backend: { ...ADMINISTRATION, 'GET /programs': FAILED } } };

/** The list of roles again, without the button to add one. */
export const RightsOfRoles: Story = { parameters: at('ADM_MNU_ROL') };
