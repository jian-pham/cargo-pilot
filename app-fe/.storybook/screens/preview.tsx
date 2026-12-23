// First: the calls of the application take the adapter that is set when their module loads.
import { resetBackend } from './backend';
import type { Preview } from '@storybook/nextjs-vite';
import { action } from 'storybook/actions';
import { Providers } from '@/common/api/Providers';
import { useTabs } from '@/common/navigation/tabs';
import { useUnsaved } from '@/common/navigation/unsaved';
import { shared } from '../preview';

const goTo = action('go to');

// A story shows one address. Going to another one is written in the Actions panel instead of leaving the story.
window.history.pushState = (_state, _title, url) => goTo(String(url));
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest?.('a[href]');
  if (!link || event.defaultPrevented) return;
  event.preventDefault();
  goTo(link.getAttribute('href'));
});

const preview: Preview = {
  ...shared,
  decorators: [
    // A new cache for each story, so none shows the answers of another one.
    (Story, { id }) => <Providers key={id}><Story /></Providers>,
    ...shared.decorators,
  ],
  parameters: { ...shared.parameters, layout: 'fullscreen' },
  beforeEach: ({ parameters }) => {
    localStorage.clear();
    sessionStorage.clear();
    if (parameters.accounts) localStorage.setItem('cargo-pilot.accounts', JSON.stringify(parameters.accounts));
    document.cookie = 'cp_access_0=story; Path=/';
    useTabs.setState({ tabs: [], ready: false });
    useUnsaved.setState({ forms: {} });
    resetBackend(parameters.backend);
  },
};

export default preview;
