import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { CrashPage } from '@/common/failures/CrashPage';
import { UncaughtErrors } from '@/common/failures/UncaughtErrors';
import { SignInScreen } from '@/modules/platform/sign-in/screens/SignInScreen';
import { ADMINISTRATION } from './administration';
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

const TRACED = { headers: { 'x-trace-id': '4bf92f3577b34da6a3ce929d0e0e4736' } };
/** The list of partners, which cannot be loaded. The parameters of a story are merged with those above, so no record is open only when it says so. */
const unread = (answer: (typeof BACKEND)[string]) => ({ ...at('MDM_CMP_PTN', { open: '' }), backend: { ...BACKEND, 'GET /partners': answer } });

export const Malformed: Story = { name: '400 Reading', parameters: unread(refusal(400, 'malformed', 'The request is malformed.')) };
export const ServerError: Story = {
  name: '500 Reading, with the trace id',
  parameters: unread({ ...refusal(500, 'unexpected', 'Something went wrong.'), ...TRACED }),
  play: async ({ canvas }) => { await expect(await canvas.findByDisplayValue('4bf92f3577b34da6a3ce929d0e0e4736')).toBeVisible(); },
};
export const Unavailable: Story = { name: '503 Reading', parameters: unread(refusal(503, 'unavailable', 'Not available now.')) };
export const NoConnection: Story = {
  name: 'No answer',
  parameters: unread('offline'),
  // It asks three times before it says so.
  play: async ({ canvas }) => { await expect(await canvas.findByText('No connection to the server', {}, { timeout: 15_000 })).toBeVisible(); },
};

let saved = false;
export const OldRows: Story = {
  name: '503 The rows from before stay',
  parameters: {
    backend: {
      ...BACKEND,
      'GET /partners': (call) => (saved ? refusal(503, 'unavailable', 'Not available now.') : (BACKEND['GET /partners'] as (from: typeof call) => ReturnType<typeof ok>)(call)),
      'PUT /partners/2': () => { saved = true; return ok({ ...PARTNERS[1], version: 2 }); },
    } satisfies typeof BACKEND,
  },
  beforeEach: () => { saved = false; },
  play: async ({ canvas }) => {
    await save(canvas);
    await expect(await canvas.findByText(/You see what was loaded before/)).toBeVisible();
    await expect((await canvas.findAllByText('BLUEWAVE'))[0]).toBeVisible();
  },
};

export const SaveServerError: Story = {
  name: '500 Saving, with the trace id',
  parameters: { backend: { ...BACKEND, 'PUT /partners/2': { ...refusal(500, 'unexpected', 'Something went wrong.'), ...TRACED } } },
  play: async ({ canvas }) => {
    await save(canvas);
    await expect(await canvas.findByTestId('trace-id')).toBeVisible();
    await expect(canvas.getByTestId('field-name')).toHaveValue('Delta Freight Forwarding JSC1');
  },
};

export const StaleOffice: Story = {
  name: '409 Somebody else saved the office first',
  parameters: { ...at('ADM_ORG_OFC', { open: '2' }), backend: { ...ADMINISTRATION, 'PUT /offices/2': STALE['PUT /partners/2'] } },
  play: Stale.play,
};

export const Crashed: Story = {
  name: 'Our own code fails in a tab',
  // No row can be drawn from this.
  parameters: unread(ok([null], { page: 0, size: 50, total: 1 })),
  play: async ({ canvas }) => {
    const again = await canvas.findByTestId('action-open-again');
    // It fades in.
    await waitFor(() => expect(again).toBeVisible());
  },
};
export const PageCrashed: Story = { name: 'Our own code fails around the tabs', render: () => <CrashPage error={new Error()} /> };
export const Unexpected: Story = {
  name: 'Our own code fails in an event',
  parameters: { test: { dangerouslyIgnoreUnhandledErrors: true } },
  render: () => <><ScreenInShell /><UncaughtErrors /></>,
  play: async ({ canvas }) => {
    await canvas.findByTestId('record-panel');
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('Told by the story') }));
    await expect(await canvas.findByTestId('unexpected-error')).toBeVisible();
  },
};
