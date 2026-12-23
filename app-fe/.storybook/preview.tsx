import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { NextIntlClientProvider } from 'next-intl';
import { Inter } from 'next/font/google';
import { useLayoutEffect } from 'react';
import { LANGUAGE_NAMES } from '@/common/navigation/address';
import '../app/globals.css';

const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-inter', display: 'swap' });

const files = import.meta.glob<Record<string, string>>('../messages/*/*.json', { eager: true, import: 'default' });
const messagesOf = (locale: string) => Object.fromEntries(
  Object.entries(files).filter(([path]) => path.startsWith(`../messages/${locale}/`)).map(([path, texts]) => [path.split('/').at(-1)!.replace('.json', ''), texts]),
);

/** What app/layout.tsx does for the application: font, theme, language and texts. */
const Page: Decorator = (Story, { globals }) => {
  const { theme, locale } = globals as { theme: string; locale: string };
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add(...inter.variable.split(' '));
    root.lang = locale;
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme, locale]);
  return (
    <NextIntlClientProvider key={locale} locale={locale} timeZone="Asia/Ho_Chi_Minh" messages={messagesOf(locale)}>
      <Story />
    </NextIntlClientProvider>
  );
};

export const shared = {
  decorators: [Page],
  initialGlobals: { theme: 'light', locale: 'en' },
  globalTypes: {
    theme: { description: 'Theme', toolbar: { icon: 'mirror', dynamicTitle: true, items: [{ value: 'light', title: 'Light' }, { value: 'dark', title: 'Dark' }, { value: 'system', title: 'As the device' }] } },
    locale: { description: 'Language', toolbar: { icon: 'globe', dynamicTitle: true, items: [{ value: 'en', title: 'English' }, { value: 'vi', title: LANGUAGE_NAMES.vi }] } },
  },
  // The page has a background of its own, which follows the theme.
  parameters: { backgrounds: { disable: true }, nextjs: { appDirectory: true } },
} satisfies Preview;
