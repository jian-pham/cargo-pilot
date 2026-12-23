import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { BrandMark, SignInArt } from '@/common/art/SignInArt';
import { safeRedirect } from '@/common/auth/redirect';
import { LocaleSwitch } from '@/common/components/LocaleSwitch';
import { parseTheme } from '@/common/components/theme';
import { ThemeSwitch } from '@/common/components/ThemeSwitch';
import { Card, CardContent } from '@/common/ui/card';
import { SignInPanel } from '@/modules/platform/SignInPanel';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[]; add?: string }> }) {
  const { redirect, add } = await searchParams;
  return (
    <div className="grid min-h-dvh bg-sunken lg:grid-cols-[5fr_7fr]">
      <div className="relative hidden overflow-hidden border-r border-border bg-selected lg:block"><SignInArt /></div>
      <main className="mx-auto flex w-full max-w-108 flex-col justify-center gap-6 px-4 py-8">
        <div className="flex items-center justify-center gap-2 text-lg font-semibold">
          <BrandMark />
          {(await getTranslations('app'))('name')}
        </div>
        <Card>
          <CardContent className="px-6 py-2">
            <SignInPanel redirect={safeRedirect(typeof redirect === 'string' ? redirect : undefined)} add={add === '1'} />
          </CardContent>
        </Card>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <LocaleSwitch />
          <ThemeSwitch initial={parseTheme((await cookies()).get('theme')?.value)} />
        </div>
      </main>
    </div>
  );
}
