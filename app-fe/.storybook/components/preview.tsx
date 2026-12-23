import type { Preview } from '@storybook/nextjs-vite';
import { shared } from '../preview';

const preview: Preview = {
  ...shared,
  tags: ['autodocs'],
  parameters: { ...shared.parameters, layout: 'padded', options: { storySort: { order: ['Overview', 'Foundations', 'Basic', 'Popups', 'Form', 'Shared', 'Data grid'] } } },
};

export default preview;
