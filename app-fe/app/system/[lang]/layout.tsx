import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { Providers } from '@/common/api/Providers';
import { parseTheme } from '@/common/components/preferences/theme';
import { SystemShell } from '@/system/shell/SystemShell';

/** Drawn in the browser: the server has no token to load data with, on purpose (ADR 0024). */
export default async function SystemLayout({ children }: { children: ReactNode }) {
  const chosen = await cookies();
  return (
    <Providers>
      <SystemShell theme={parseTheme(chosen.get('theme')?.value)} wideMenu={chosen.get('menu')?.value !== 'small'}>{children}</SystemShell>
    </Providers>
  );
}
