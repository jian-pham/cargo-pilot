import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BACKEND, CONTEXT, ok } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Profile', component: ScreenInShell, parameters: { ...at('PROFILE'), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongNames: Story = {
  parameters: {
    backend: {
      ...BACKEND,
      'GET /context': ok({
        ...CONTEXT, tenantName: 'Pacific and Atlantic International Logistics, Warehousing and Customs Services Company Limited',
        displayName: 'Maximiliana Alexandra Konstantinopoulou-Featherstonehaugh', office: { ...CONTEXT.office, name: 'Ho Chi Minh City, Cat Lai terminal and bonded warehouse' },
      }),
    },
  },
};
