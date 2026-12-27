import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent } from 'storybook/test';
import { SignInScreen } from '@/modules/platform/SignInScreen';
import { BACKEND, CONTEXT, ok, PARTNERS, READER, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

/** What the user meets when something is refused. The texts of a save come from the backend, so they are written here again. */
const meta = { title: 'Failures', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN', { open: '2' }), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const planned = (code: string, name: string, group: { code: string; name: string }) =>
  ({ code, name, area: { code: 'OCE', name: 'Ocean' }, group, controls: [] });
const ADMINISTRATOR = {
  ...CONTEXT,
  programs: [
    planned('OCE_MST_OEM', 'Export master B/L', { code: 'MST', name: 'Master B/L' }),
    planned('OCE_HBL_OEH', 'Export house B/L', { code: 'HBL', name: 'House B/L' }),
    ...CONTEXT.programs,
  ],
};

const save = async (canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'], field = 'field-name') => {
  await userEvent.click(await canvas.findByTestId('action-edit'));
  await userEvent.type(await canvas.findByTestId(field), '1');
  await userEvent.click(canvas.getByTestId('action-submit'));
  await userEvent.click(await canvas.findByTestId('action-confirm'));
};

export const NoPage: Story = {
  name: '404 A program without a page',
  parameters: { ...at('OCE_MST_OEM'), backend: { ...BACKEND, 'GET /context': ok(ADMINISTRATOR) } },
};

export const SessionEnded: Story = {
  name: '401 The session has ended',
  render: () => <SignInScreen redirect="/en/MDM_CMP_PTN?open=2" add={false} ended theme="light" />,
  parameters: { accounts: [{ slot: 0, tenant: 'DEMO', loginId: 'anna', displayName: 'Anna Berg', refreshToken: null }] },
};

export const ScreenForbidden: Story = {
  name: '403 Opening a screen',
  parameters: { ...at('MDM_CMP_PTN'), backend: { ...BACKEND, 'GET /context': ok({ ...CONTEXT, programs: [] }) } },
};

let rightTaken = false;
export const SaveForbidden: Story = {
  name: '403 Saving, after the right was taken away',
  parameters: {
    backend: {
      ...BACKEND,
      'GET /context': () => ok(rightTaken ? READER : CONTEXT),
      'PUT /partners/2': () => { rightTaken = true; return refusal(403, 'forbidden', 'You do not have permission to do this.'); },
    },
  },
  play: async ({ canvas }) => {
    await save(canvas);
    await expect(await canvas.findByText('You do not have permission to do this.')).toBeVisible();
    await expect(await canvas.findByText('You can view this record but not change it.')).toBeVisible();
  },
  beforeEach: () => { rightTaken = false; },
};

export const UnknownAddress: Story = { name: '404 Unknown address', parameters: at('NOTHING') };

export const RecordMissing: Story = {
  name: '404 Record does not exist',
  parameters: { backend: { ...BACKEND, 'GET /partners/2': refusal(404, 'notFound', 'This record does not exist.') } },
};

const STALE = { ...BACKEND, 'PUT /partners/2': refusal(409, 'staleVersion', 'Someone else changed this record. Reload it and try again.') };
export const Stale: Story = {
  name: '409 Somebody else saved first',
  parameters: { backend: STALE },
  play: async ({ canvas }) => {
    await save(canvas);
    await expect(await canvas.findByTestId('action-reload')).toBeVisible();
  },
};

let refused = false;
export const StaleReloaded: Story = {
  name: '409 The new version is loaded',
  parameters: {
    backend: {
      ...STALE,
      'PUT /partners/2': () => { refused = true; return STALE['PUT /partners/2']; },
      'GET /partners/2': () => ok(refused ? { ...PARTNERS[1], name: 'Delta Freight, changed by Ben', version: 2 } : PARTNERS[1]),
    },
  },
  beforeEach: () => { refused = false; },
  play: async ({ canvas }) => {
    await save(canvas);
    await userEvent.click(await canvas.findByTestId('action-reload'));
    await userEvent.click(await screen.findByTestId('action-confirm'));
    await expect(await canvas.findByDisplayValue('Delta Freight, changed by Ben')).toBeVisible();
    await expect(canvas.queryByTestId('action-reload')).toBeNull();
  },
};

export const Duplicate: Story = {
  name: '409 The code is taken',
  parameters: {
    backend: {
      ...BACKEND,
      'PUT /partners/2': refusal(409, 'conflict', 'This conflicts with existing data, such as a code already in use.', [{ name: 'code', code: 'duplicate', message: 'This code is taken.' }]),
    },
  },
  play: async ({ canvas }) => {
    await save(canvas, 'field-code');
    await expect(await canvas.findByText('This code is taken.')).toBeVisible();
  },
};
