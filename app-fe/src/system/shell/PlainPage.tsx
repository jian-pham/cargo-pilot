import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BrandMark } from '@/common/art/SignInArt';
import { parseTheme } from '@/common/components/preferences/theme';
import { ThemeSwitch } from '@/common/components/preferences/ThemeSwitch';
import { Card, CardContent } from '@/common/ui/card';

/** Around the pages without a session. Plain on purpose, so that nobody takes them for those of the customers. */
export async function PlainPage({ children, preferences }: { children: ReactNode; preferences?: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 bg-sunken px-4 py-8">
      <div className="flex items-center justify-center gap-2 text-lg font-semibold"><BrandMark />{(await getTranslations('system'))('name')}</div>
      <Card className="w-96 max-w-full">
        <CardContent className="px-6 py-2">{children}</CardContent>
      </Card>
      <div className="flex justify-center gap-2">
        {preferences}
        <ThemeSwitch initial={parseTheme((await cookies()).get('theme')?.value)} />
      </div>
    </main>
  );
}
