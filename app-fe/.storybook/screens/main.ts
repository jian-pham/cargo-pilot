import type { StorybookConfig } from '@storybook/nextjs-vite';
import { shared } from '../main';

// No docs page: it would draw several screens at once, and they share one address, one backend and one list of tabs.
const config: StorybookConfig = {
  ...shared,
  stories: ['../../stories/screens/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
};

export default config;
