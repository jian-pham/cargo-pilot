import type { StorybookConfig } from '@storybook/nextjs-vite';
import { shared } from '../main';

const config: StorybookConfig = {
  ...shared,
  stories: ['../../stories/components/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  // Everything else the grid can do. It appears in the menu while `pnpm storybook` runs in the gridnova repository.
  refs: { gridnova: { title: 'gridnova (all features)', url: 'http://localhost:6006' } },
};

export default config;
