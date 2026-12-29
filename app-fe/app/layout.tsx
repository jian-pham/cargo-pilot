import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { parseTheme } from '@/common/components/preferences/theme';
import { UncaughtErrors } from '@/common/failures/UncaughtErrors';
import './globals.css';

/** Downloaded when the application is built and served by us: no user's browser calls Google. */
const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = { title: 'Cargo Pilot' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = parseTheme((await cookies()).get('theme')?.value);
  return (
    <html lang={await getLocale()} className={inter.variable} data-theme={theme === 'system' ? undefined : theme}>
      <body><NextIntlClientProvider>{children}<UncaughtErrors /></NextIntlClientProvider></body>
    </html>
  );
}
