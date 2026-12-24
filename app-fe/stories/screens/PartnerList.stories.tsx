import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BACKEND, ok, PARTNERS, READER, refusal } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Partner/List', component: ScreenInShell, parameters: { ...at('MDM_CMP_PTN'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

const answering = (answer: unknown) => ({ backend: { ...BACKEND, 'GET /partners': answer } });

export const Default: Story = {};
export const ReadOnly: Story = { parameters: { backend: { ...BACKEND, 'GET /context': ok(READER) } } };
export const Searched: Story = { parameters: at('MDM_CMP_PTN', { q: 'delta' }) };
export const NoMatch: Story = { parameters: at('MDM_CMP_PTN', { q: 'zebra' }) };
export const Empty: Story = { parameters: answering(ok([], { page: 0, size: 50, total: 0 })) };
export const SecondPage: Story = { parameters: { ...at('MDM_CMP_PTN', { page: '2' }), ...answering(ok(PARTNERS, { page: 1, size: 50, total: 130 })) } };
export const Loading: Story = { parameters: answering('never') };
export const Failed: Story = { parameters: answering(refusal(500, 'unexpected', 'Something went wrong. Please try again.')) };
