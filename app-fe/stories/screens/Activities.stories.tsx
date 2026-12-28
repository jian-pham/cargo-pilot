import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { ACTIVITIES, AUDIT } from './activities';
import { ok, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Actions of users', component: ScreenInShell, parameters: { ...at('ADM_LOG_ACT'), backend: AUDIT } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const answering = (answer: unknown) => ({ backend: { ...AUDIT, 'GET /activities': answer } });

export const Default: Story = {};
export const Filtered: Story = { parameters: at('ADM_LOG_ACT', { result: 'refused' }) };
export const NoMatch: Story = { parameters: at('ADM_LOG_ACT', { loginId: 'nobody' }) };
export const SecondPage: Story = { parameters: { ...at('ADM_LOG_ACT', { page: '2' }), ...answering(ok(ACTIVITIES, { page: 1, size: 50, total: 130 })) } };
export const Loading: Story = { parameters: answering('never') };
export const Failed: Story = { parameters: answering(refusal(500, 'internal', 'Something went wrong. Please try again.')) };

/** The tab fades in, so what is there already is not visible yet. */
const sees = (canvas: { getByText: (text: string) => HTMLElement }, text: string) => waitFor(() => expect(canvas.getByText(text)).toBeVisible());
export const Saved: Story = {
  parameters: at('ADM_LOG_ACT', { open: '4' }),
  play: async ({ canvas }) => { await sees(canvas, 'Delta Freight Forwarding JSC'); },
};
export const Refused: Story = {
  parameters: at('ADM_LOG_ACT', { open: '5' }),
  play: async ({ canvas }) => { await sees(canvas, 'This action changed no data.'); },
};
export const RefusedSignIn: Story = {
  parameters: at('ADM_LOG_ACT', { open: '2' }),
  play: async ({ canvas }) => { await sees(canvas, '203.0.113.7'); },
};
export const ActionLoading: Story = { parameters: { ...at('ADM_LOG_ACT', { open: '4' }), backend: { ...AUDIT, 'GET /activities/4': 'never' } } };
export const ActionMissing: Story = {
  parameters: { ...at('ADM_LOG_ACT', { open: '4' }), backend: { ...AUDIT, 'GET /activities/4': refusal(404, 'notFound', 'This record does not exist.') } },
};
