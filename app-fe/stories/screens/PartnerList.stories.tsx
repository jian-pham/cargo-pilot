import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Backend } from '../../.storybook/screens/backend';
import { BACKEND, COLUMNS, ok, OWN_COLUMNS, PARTNERS, READER, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Partner/List', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const answering = (answer: unknown) => ({ backend: { ...BACKEND, 'GET /partners': answer } });

export const Default: Story = {};
export const ActionsOfARow: Story = {
  play: async ({ canvas }) => {
    await userEvent.pointer({ keys: '[MouseRight]', target: await canvas.findByRole('gridcell', { name: 'DELTA' }) });
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Detail' })).toBeVisible());
  },
};
export const ReadOnly: Story = { parameters: { backend: { ...BACKEND, 'GET /context': ok(READER) } } };
export const Searched: Story = { parameters: at('MDM_CMP_PTN', { q: 'delta' }) };
export const NoMatch: Story = { parameters: at('MDM_CMP_PTN', { q: 'zebra' }) };
export const OfAGroup: Story = {
  parameters: at('MDM_CMP_PTN', { partnerGroup: 'OLD' }),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId('filter-partnerGroup')).toHaveTextContent('Old group'));
    await expect(await canvas.findByRole('gridcell', { name: 'DELTA' })).toBeVisible();
    await expect(canvas.queryByRole('gridcell', { name: 'BLUEWAVE' })).toBeNull();
  },
};
export const NoneInGroup: Story = { parameters: at('MDM_CMP_PTN', { partnerGroup: 'VIP' }) };
/** The company hides the field, so a filter from an old address counts no more. */
export const HiddenGroup: Story = {
  parameters: { ...at('MDM_CMP_PTN', { partnerGroup: 'OLD' }), backend: { ...BACKEND, 'GET /settings/MDM_CMP_PTN': ok({ ...COLUMNS, values: { 'field.partnerGroup.use': 'hidden' } }) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('gridcell', { name: 'BLUEWAVE' })).toBeVisible();
    await expect(canvas.queryByTestId('filter-partnerGroup')).toBeNull();
  },
};
/** The list got its settings before a colleague added "New group". The form brings the name along. */
const late = { settings: 0, saved: false };
export const ChoiceAddedMeanwhile: Story = {
  beforeEach: () => { Object.assign(late, { settings: 0, saved: false }); },
  parameters: {
    ...at('MDM_CMP_PTN', { open: 'new' }),
    backend: {
      ...BACKEND,
      'GET /settings/MDM_CMP_PTN': () => ok(late.settings++ === 0 ? COLUMNS : { ...COLUMNS, choices: { partnerGroup: [...COLUMNS.choices.partnerGroup!, { code: 'NEW', name: 'New group', active: true }] } }),
      'GET /partners': () => { const rows = late.saved ? [...PARTNERS, { ...PARTNERS[0]!, id: 6, code: 'LATE', partnerGroup: 'NEW' }] : PARTNERS; return ok(rows, { page: 0, size: 50, total: rows.length }); },
      'POST /partners': ({ body }) => { late.saved = true; return ok({ ...body, id: 6, version: 0 }); },
    } satisfies Backend,
  },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByTestId('field-code'), 'LATE');
    await userEvent.type(canvas.getByTestId('field-name'), 'Late Partner');
    await userEvent.type(await canvas.findByTestId('field-partnerGroup'), 'new');
    await userEvent.click(await screen.findByRole('option', { name: 'New group' }));
    await userEvent.click(canvas.getByTestId('action-submit'));
    await userEvent.click(await canvas.findByTestId('action-confirm'));
    await expect(await canvas.findByRole('gridcell', { name: 'New group' })).toBeVisible();
  },
};
export const Empty: Story = { parameters: answering(ok([], { page: 0, size: 50, total: 0 })) };
export const SecondPage: Story = { parameters: { ...at('MDM_CMP_PTN', { page: '2' }), ...answering(ok(PARTNERS, { page: 1, size: 50, total: 130 })) } };
const columns = (answer: unknown) => ({ backend: { ...BACKEND, 'GET /settings/MDM_CMP_PTN': answer } });
export const OwnColumns: Story = { parameters: columns(ok(OWN_COLUMNS)) };
export const LockedColumns: Story = { parameters: columns(ok({ ...COLUMNS, columnsLocked: true })) };
export const ColumnsFailed: Story = { parameters: columns(refusal(500, 'unexpected', 'Something went wrong. Please try again.')) };
export const Loading: Story = { parameters: answering('never') };
export const Failed: Story = { parameters: answering(refusal(500, 'unexpected', 'Something went wrong. Please try again.')) };
