import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';
import { useUnsaved } from '@/common/navigation/unsaved';
import { ADMINISTRATION } from './administration';
import { BACKEND, ok, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';
import { SETUP, setup } from './setup';

/** The mode in which a company sets up a screen (02-design/screen-setup.md). */
const meta = {
  title: 'Setup', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN', { setup: '1' }), backend: SETUP },
  beforeEach: () => { setup.kept = {}; },
} satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Out of the mode. What a story gives is added to the address of the others. */
const used = (tab: string, query: Record<string, string> = {}) => at(tab, { setup: '', ...query });
type Canvas = { findByTestId: (id: string) => Promise<HTMLElement>; getByTestId: (id: string) => HTMLElement; queryByTestId: (id: string) => HTMLElement | null };
const click = async (canvas: Canvas, id: string) => userEvent.click(await canvas.findByTestId(id));
const choose = async (canvas: Canvas, option: string, entry: string) => {
  await click(canvas, option);
  await userEvent.click(await screen.findByRole('option', { name: entry }));
};
const save = async (canvas: Canvas) => { await click(canvas, 'action-setup-save'); await click(canvas, 'action-confirm'); };
const headings = () => screen.getAllByRole('columnheader').map((one) => one.textContent?.trim()).filter(Boolean);

export const List: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(headings()).toEqual(['Code', 'Name', 'Partner group', 'Tax ID', 'Email', 'Status']));
    // Nothing of the list can be pressed, and no record can be made.
    for (const id of ['search', 'action-new', 'action-columns', 'page-size', 'filter-partnerGroup']) await expect(canvas.queryByTestId(id)).toBeNull();
    await expect(await canvas.findByTestId('option-page-size-MDM_CMP_PTN')).toHaveTextContent('100');
  },
};
export const HiddenColumn: Story = {
  play: async ({ canvas }) => {
    const heading = await screen.findByRole('columnheader', { name: 'Tax ID' });
    await userEvent.click(heading);
    await click(canvas, 'setup-hidden');
    await waitFor(() => expect(headings()).toEqual(['Code', 'Name', 'Partner group', 'Email', 'Status']));
    await click(canvas, 'setup-all');
    await expect(canvas.getByTestId('setup-choose-taxId')).toHaveTextContent('Hidden');
    await click(canvas, 'setup-lock');
    await click(canvas, 'action-setup-save');
    await waitFor(() => expect(screen.getByText(/lose sight of that/)).toBeVisible());
    await click(canvas, 'action-confirm');
    await waitFor(() => expect(canvas.queryByTestId('action-setup-save')).toBeNull());
    await expect(setup.kept['MDM_CMP_PTN columns']).toMatchObject({ locked: true });
    // And back to those of the product.
    await click(canvas, 'action-columns-back');
    await click(canvas, 'action-confirm');
    await waitFor(() => expect(headings()).toContain('Tax ID'));
    await expect(setup.kept).toEqual({});
  },
};
export const Discarded: Story = {
  play: async ({ canvas }) => {
    await click(canvas, 'setup-choose-email');
    await click(canvas, 'setup-hidden');
    await waitFor(() => expect(headings()).not.toContain('Email'));
    await waitFor(() => expect(Object.keys(useUnsaved.getState().forms)).toHaveLength(1));
    await click(canvas, 'action-setup-discard');
    await waitFor(() => expect(headings()).toContain('Email'));
    await waitFor(() => expect(Object.keys(useUnsaved.getState().forms)).toHaveLength(0));
  },
};
export const FixedColumn: Story = { play: async ({ canvas }) => { await click(canvas, 'setup-choose-code'); await expect(canvas.queryByTestId('setup-hidden')).toBeNull(); await expect(canvas.getByTestId('setup-name')).toBeVisible(); } };
export const RenamedColumn: Story = {
  play: async ({ canvas }) => {
    await click(canvas, 'setup-choose-taxId');
    await userEvent.type(await canvas.findByTestId('setup-name'), "Buyer's VAT number ");
    await waitFor(() => expect(headings()).toContain('Tax ID'));
    await save(canvas);
    await waitFor(() => expect(headings()).toContain("Buyer's VAT number"));
    await expect(setup.kept['MDM_CMP_PTN label.taxId']!.value).toEqual({ en: "Buyer's VAT number" });
    await expect(canvas.getByTestId('setup-panel')).toHaveTextContent('Our name: Tax ID');
    await expect(await canvas.findByTestId('action-name-back')).toBeVisible();
  },
};
/** The reason stands at the input, and what was typed stays. */
export const RefusedName: Story = {
  parameters: { backend: { ...SETUP, 'PUT /options/MDM_CMP_PTN/label.taxId': refusal(400, 'validation', 'Some fields are not right.', [{ name: 'value', code: 'invalid', message: 'A name has none of { } < >.' }]) } },
  play: async ({ canvas }) => {
    await click(canvas, 'setup-choose-taxId');
    await fireEvent.change(await canvas.findByTestId('setup-name'), { target: { value: 'VAT <number>' } });
    await click(canvas, 'setup-all');
    await save(canvas);
    await expect(await canvas.findByText('A name has none of { } < >.')).toBeVisible();
    await expect(canvas.getByTestId('setup-name')).toHaveValue('VAT <number>');
    await expect(canvas.getByTestId('setup-name')).toHaveAttribute('aria-invalid', 'true');
  },
};
export const Form: Story = {
  play: async ({ canvas }) => {
    await click(canvas, 'setup-view-form');
    await click(canvas, 'setup-field-taxId');
    await choose(canvas, 'option-field.taxId.use-MDM_CMP_PTN', 'Hidden');
    // Still there, or nobody could bring it back.
    const target = async () => (await canvas.findByTestId('setup-field-taxId')).parentElement!;
    await waitFor(async () => expect(within(await target()).getByText('Hidden')).toBeVisible());
    await expect(canvas.getByTestId('field-taxId')).toBeVisible();
    await choose(canvas, 'option-field.taxId.use-MDM_CMP_PTN', 'Required');
    await waitFor(async () => expect(within(await target()).getByText('Required')).toBeVisible());
    // "Active" has nothing to set, and nothing can be saved.
    await expect(canvas.getByTestId('field-active')).toBeVisible();
    await expect(canvas.queryByTestId('setup-field-active')).toBeNull();
    await expect(canvas.queryByTestId('action-submit')).toBeNull();
    await click(canvas, 'setup-all');
    await expect(within(canvas.getByTestId('setup-panel')).getAllByTestId(/^setup-choose-/).map((one) => one.dataset.testid)).toEqual(
      ['code', 'name', 'partnerGroup', 'taxId', 'address', 'email'].map((name) => `setup-choose-${name}`));
  },
};
export const FormWithTheKeyboard: Story = {
  play: async ({ canvas }) => {
    await click(canvas, 'setup-view-form');
    (await canvas.findByTestId('setup-field-partnerGroup')).focus();
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByTestId('option-field.partnerGroup.use-MDM_CMP_PTN')).toBeVisible();
    await userEvent.type(canvas.getByTestId('setup-name'), 'Kind of partner');
    await save(canvas);
    await waitFor(() => expect(canvas.getByText('Kind of partner', { selector: 'label' })).toHaveAttribute('title', 'Partner group'));
  },
};
export const WithoutRecords: Story = {
  parameters: { backend: { ...SETUP, 'GET /partners': ok([], { page: 0, size: 50, total: 0 }) } },
  play: async () => { await waitFor(() => expect(headings()).toHaveLength(6)); await waitFor(() => expect(screen.getByText('No partners yet.')).toBeVisible()); },
};
export const RecordsNotLoaded: Story = {
  parameters: { backend: { ...SETUP, 'GET /partners': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } },
  play: async () => { await waitFor(() => expect(headings()).toHaveLength(6)); },
};
export const OptionsNotLoaded: Story = { parameters: { backend: { ...SETUP, 'GET /options': refusal(500, 'unexpected', 'Something went wrong. Please try again.') } } };
export const OwnColumns: Story = {
  parameters: { backend: { ...SETUP, 'GET /settings/MDM_CMP_PTN': () => { const answer = (SETUP['GET /settings/MDM_CMP_PTN'] as () => { body: { data: object } })(); return ok({ ...answer.body.data, ownColumns: true }); } } },
  play: async ({ canvas }) => { await expect(await canvas.findByText(/You arranged this list for yourself/)).toBeVisible(); },
};
export const LocationsList: Story = { parameters: at('MDM_LOC_LCN', { setup: '1' }), play: async () => { await waitFor(() => expect(headings()).toEqual(['Code', 'Name', 'Country', 'Kinds', 'Time zone', 'Status'])); } };
export const LocationsForm: Story = {
  parameters: at('MDM_LOC_LCN', { setup: '1' }),
  play: async ({ canvas }) => {
    await click(canvas, 'setup-view-form');
    await click(canvas, 'setup-field-country');
    const country = await canvas.findByTestId('option-field.country.initial-MDM_LOC_LCN');
    await userEvent.clear(country);
    await userEvent.type(country, 'norw');
    await userEvent.click(await screen.findByRole('option', { name: 'Norway (NO)' }));
    await waitFor(() => expect(canvas.getByTestId('field-country')).toHaveValue('Norway (NO)'));
    await expect(await canvas.findByTestId('field-kinds')).toBeVisible();
  },
};

/** Without the right the address shows the usual screen. */
export const WithoutTheRight: Story = {
  parameters: { backend: BACKEND },
  play: async ({ canvas }) => {
    await canvas.findByTestId('search');
    await expect(canvas.queryByTestId('setup')).toBeNull();
    await click(canvas, 'action-columns');
    await waitFor(() => expect(screen.getByText('Back to the company\'s columns')).toBeVisible());
    await expect(screen.queryByTestId('action-set-up')).toBeNull();
  },
};
const locked = { 'MDM_CMP_PTN columns': { locked: true, value: [{ name: 'code', width: 120, hidden: false }, { name: 'taxId', width: null, hidden: false }, { name: 'name', width: null, hidden: false },
  { name: 'partnerGroup', width: null, hidden: false }, { name: 'status', width: null, hidden: false }, { name: 'email', width: null, hidden: true }] } };
/** The administrator must get in again to unlock. */
export const LockedColumns: Story = {
  parameters: used('MDM_CMP_PTN'),
  beforeEach: () => { setup.kept = locked; },
  play: async ({ canvas }) => {
    await click(canvas, 'action-columns');
    // The menu fades in.
    await waitFor(() => expect(screen.getByText('Your company decides about these columns.')).toBeVisible());
    await expect(screen.getByRole('menuitemcheckbox', { name: 'Tax ID' })).toHaveAttribute('aria-disabled', 'true');
    await expect(screen.getByTestId('action-set-up')).toBeVisible();
  },
};
const renamed = { 'MDM_CMP_PTN label.taxId': { locked: false, value: { en: 'VAT number' } } };
/** In the list, the details, the history and the form, with our name on hover. */
export const NamesOfTheCompany: Story = {
  parameters: { ...used('MDM_CMP_PTN', { open: '2' }), backend: { ...SETUP, 'GET /partners/2/history': ok([
    { id: 2, at: { epoch: 1798078320000, local: '2026-12-24T09:12:00+07:00', zone: 'Asia/Ho_Chi_Minh', offset: '+07:00' }, loginId: 'anna', userName: 'Anna Berg', screen: null, apiMethod: 'PUT', apiPath: '/api/partners/{id}',
      entity: 'TradePartner', action: 'UPDATE', changes: [{ field: 'taxId', before: 'T1', after: 'T2' }] }], { page: 0, size: 20, total: 1 }) } },
  beforeEach: () => { setup.kept = renamed; },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('VAT number', { selector: 'dt' })).toHaveAttribute('title', 'Tax ID');
    await expect(await screen.findByRole('columnheader', { name: 'VAT number' })).toBeVisible();
    await click(canvas, 'view-history');
    await expect(await canvas.findByTestId('change-taxId')).toHaveTextContent('VAT number: T1');
    await click(canvas, 'view-details');
    await click(canvas, 'action-edit');
    await expect(await canvas.findByText('VAT number', { selector: 'label' })).toHaveAttribute('title', 'Tax ID');
  },
};
/** Nothing is drawn with our names first. */
export const NamesComeLate: Story = { parameters: { ...used('MDM_CMP_PTN'), backend: { ...SETUP, 'GET /settings/MDM_CMP_PTN': 'never' } } };

export const EntranceOnOptions: Story = {
  parameters: used('ADM_SYS_OPT'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('action-set-up-MDM_CMP_PTN')).toHaveAttribute('href', '/u/0/en/MDM_CMP_PTN?setup=1');
    // Columns and names are set on the screen itself.
    await expect(canvas.queryByTestId('option-label.taxId-MDM_CMP_PTN')).toBeNull();
  },
};
/** Whoever may not open the screen itself gets no way to it. */
export const NoEntranceWithoutTheScreen: Story = {
  parameters: { ...used('ADM_SYS_OPT'), backend: { ...SETUP, 'GET /context': ADMINISTRATION['GET /context']! } },
  play: async ({ canvas }) => {
    await canvas.findByTestId('action-set-up-MDM_CMP_PTN');
    await expect(canvas.queryByTestId('action-set-up-MDM_LOC_LCN')).toBeNull();
  },
};
export const DifferencesInWords: Story = {
  parameters: { ...used('ADM_SYS_OPT', { open: '2' }), backend: { ...SETUP, 'GET /options/backups/2': ok({
    backup: { id: 2, kind: 'WEEK', period: '2026-12-14', createdAt: { epoch: 1797786720000, local: '2026-12-21T00:12:00+07:00', zone: 'Asia/Ho_Chi_Minh', offset: '+07:00' }, version: 9 }, file: { tenant: 'demo', version: 9 },
    compared: { version: 12, leftOut: ['MDM_CMP_PTN columns: fax'], differences: [
      { place: 'MDM_CMP_PTN', placeLabel: 'Trade partners', name: 'columns', label: 'Columns', type: 'columns', now: null, nowLocked: false, thenLocked: true,
        then: [{ name: 'taxId', width: 160, hidden: false }, { name: 'code', width: null, hidden: false }, { name: 'email', width: null, hidden: true }],
        columns: [{ name: 'taxId', label: 'VAT number (Tax ID)', fixed: false }, { name: 'code', label: 'Code', fixed: true }, { name: 'email', label: 'Email', fixed: false }] },
      { place: 'MDM_CMP_PTN', placeLabel: 'Trade partners', name: 'label.taxId', label: 'Name of VAT number (Tax ID)', type: 'label', now: { en: 'VAT number' }, then: { en: 'VAT number', vi: 'Mã số thuế GTGT' } },
    ] },
  }) } },
  play: async ({ canvas }) => {
    const text = await canvas.findByTestId('differences');
    await expect(text).toHaveTextContent('VAT number (Tax ID) (160), Code, Email (hidden); users follow it');
    await expect(text).toHaveTextContent('English: VAT number; Tiếng Việt: Mã số thuế GTGT');
  },
};
