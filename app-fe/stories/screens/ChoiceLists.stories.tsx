import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, userEvent, waitFor } from 'storybook/test';
import type { Call } from '../../.storybook/screens/backend';
import { ADMINISTRATION, GROUPS } from './administration';
import { ok, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Choice lists', component: ScreenInShell, parameters: { ...at('ADM_SYS_MCD'), backend: ADMINISTRATION } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = { findByTestId: (id: string) => Promise<HTMLElement> };

const FAILED = refusal(500, 'internal', 'Something went wrong. Please try again.');
const answering = (key: string, answer: unknown) => ({ backend: { ...ADMINISTRATION, [key]: answer } });
const openGroups = async (canvas: Canvas) => userEvent.click(await canvas.findByTestId('list-partner-group'));

/** The first list, a fixed one: nothing can be added, and what the product brought is not deleted. */
export const Fixed: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('gridcell', { name: 'PREPAID' })).toBeVisible();
    await expect(canvas.getByTestId('action-table-save')).toBeVisible();
    await expect(canvas.queryByTestId('action-new')).toBeNull();
  },
};
export const Open: Story = {
  play: async ({ canvas }) => {
    await openGroups(canvas);
    await expect(await canvas.findByTestId('active-OLD')).not.toBeChecked();
    await expect(canvas.getByTestId('action-new')).toBeEnabled();
  },
};
/** What waits belongs to this list, so the others rest. */
export const Unsaved: Story = {
  play: async ({ canvas, canvasElement }) => {
    await openGroups(canvas);
    await userEvent.click(await canvas.findByTestId('active-AGENT'));
    await waitFor(() => expect(canvas.getByTestId('active-AGENT')).not.toBeChecked());
    await userEvent.click(canvas.getByTestId('action-new'));
    await waitFor(() => expect(canvasElement.querySelector('[data-row-id="new-1"] [data-col-id="sortOrder"]')).toHaveTextContent('70'));
    await expect(canvas.getByTestId('action-table-save')).toHaveTextContent('Save (2)');
    await expect(canvas.getByTestId('list-freight-terms')).toBeDisabled();
  },
};
/** What was sent, as the design has it. */
const sent: { body: unknown } = { body: null };
export const SavedTogether: Story = {
  beforeEach: () => { sent.body = null; },
  parameters: answering('POST /choice-lists/partner-group/changes', ({ body }: Call) => { sent.body = body; return ok(GROUPS); }),
  play: async ({ canvas, canvasElement }) => {
    const type = async (column: string, text: string) => {
      const cell = () => canvasElement.querySelector<HTMLElement>(`[data-row-id="new-1"] [data-col-id="${column}"]`)!;
      await userEvent.click(cell());
      await userEvent.keyboard(`${text}{Enter}`);
      await waitFor(() => expect(cell()).toHaveTextContent(text.toUpperCase()));
    };
    await openGroups(canvas);
    await userEvent.click(await canvas.findByTestId('active-AGENT'));
    await userEvent.click(canvas.getByRole('gridcell', { name: 'VIP' }));
    await waitFor(() => expect(canvas.getByTestId('action-list-delete')).toBeEnabled());
    await userEvent.click(canvas.getByTestId('action-list-delete'));
    await userEvent.click(canvas.getByTestId('action-new'));
    await waitFor(() => expect(canvasElement.querySelector('[data-row-id="new-1"]')).toBeVisible());
    await type('code', 'new');
    await type('name', 'NEW ONE');
    await type('sortOrder', '15');
    await userEvent.click(canvas.getByTestId('action-table-save'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await waitFor(() => expect(sent.body).toEqual({
      added: [{ code: 'NEW', name: 'NEW ONE', names: {}, sortOrder: 15, active: true, remark: null }],
      changed: [{ id: 3, name: 'Overseas agent', names: { vi: 'Đại lý nước ngoài' }, sortOrder: 10, active: false, remark: null, version: 0 }],
      deleted: [{ id: 5, version: 0 }],
    }));
    await waitFor(() => expect(canvas.getByTestId('action-table-save')).toHaveTextContent(/^Save$/));
  },
};
const IN_USE = 'A record has this choice. Make it inactive instead.';
export const DeleteRefused: Story = {
  parameters: answering('POST /choice-lists/partner-group/changes', refusal(400, 'validation', 'Some fields are not right.', [{ name: 'deleted[0].code', code: 'choiceInUse', message: IN_USE }])),
  play: async ({ canvas, canvasElement }) => {
    await openGroups(canvas);
    const code = await canvas.findByRole('gridcell', { name: 'VIP' });
    // The product's own choice cannot be marked at all.
    await userEvent.click(canvas.getByRole('gridcell', { name: 'AGENT' }));
    await expect(canvas.getByTestId('action-list-delete')).toBeDisabled();
    await userEvent.click(code);
    await waitFor(() => expect(canvas.getByTestId('action-list-delete')).toBeEnabled());
    await userEvent.click(canvas.getByTestId('action-list-delete'));
    await userEvent.click(canvas.getByTestId('action-table-save'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await waitFor(() => expect(canvasElement.querySelector('[data-row-id="5"] [data-refused]')).toHaveAttribute('title', IN_USE));
  },
};
/** Delete stands in the menu of a row too, and there is no "Detail": the table shows everything. */
export const MenuOfARow: Story = {
  play: async ({ canvas }) => {
    await openGroups(canvas);
    await fireEvent.contextMenu(await canvas.findByRole('gridcell', { name: 'VIP' }));
    await waitFor(() => expect(document.querySelector('[data-id="action-row-delete"]')).toBeVisible());
    await expect(document.querySelector('[data-id="action-row-detail"]')).toBeNull();
  },
};
const context = (ADMINISTRATION['GET /context'] as { body: { data: { programs: { controls: { code: string }[] }[] } } }).body.data;
export const ReadOnly: Story = {
  parameters: answering('GET /context', ok({ ...context, programs: context.programs.map((one) => ({ ...one, controls: one.controls.filter(({ code }) => code !== 'choice-list:write') })) })),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('You can view these choices but not change them.')).toBeVisible());
    await expect(canvas.queryByTestId('table-buttons')).toBeNull();
  },
};
/** "Partner group" starts like this. */
export const NoChoices: Story = { parameters: answering('GET /choice-lists/partner-group/choices', ok([])), play: ({ canvas }) => openGroups(canvas) };
export const NoLists: Story = { parameters: answering('GET /choice-lists', ok([])) };
export const Loading: Story = { parameters: answering('GET /choice-lists', 'never') };
export const Failed: Story = { parameters: answering('GET /choice-lists', FAILED) };
export const ChoicesFailed: Story = { parameters: answering('GET /choice-lists/freight-terms/choices', FAILED) };
