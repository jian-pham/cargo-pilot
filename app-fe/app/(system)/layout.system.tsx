import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from '@/common/api/Providers';
import { parseTheme } from '@/common/components/theme';
import { SystemShell } from '@/system/shell/SystemShell';

/** Drawn in the browser: the server has no token to load data with, on purpose (ADR 0024). */
export default async function SystemLayout({ children }: { children: ReactNode }) {
  return <Providers><SystemShell theme={parseTheme((await cookies()).get('theme')?.value)}>{children}</SystemShell></Providers>;
}
