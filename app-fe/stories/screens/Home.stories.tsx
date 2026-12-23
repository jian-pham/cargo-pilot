import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BACKEND } from './data';
import { at, ScreenInShell } from './ScreenInShell';

const meta = { title: 'Home', component: ScreenInShell, parameters: { ...at(''), backend: BACKEND } } satisfies Meta<typeof ScreenInShell>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
