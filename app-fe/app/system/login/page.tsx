import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { BrandMark } from '@/common/art/SignInArt';
import { LocaleSwitch } from '@/common/components/LocaleSwitch';
import { parseTheme } from '@/common/components/theme';
import { ThemeSwitch } from '@/common/components/ThemeSwitch';
import { Card, CardContent } from '@/common/ui/card';
import { SystemSignIn } from '@/system/session/SystemSignIn';

/** Plain on purpose, so that nobody takes it for the customers' sign-in page. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const { redirect } = await searchParams;
  return (
    <main className="grid min-h-dvh place-content-center gap-6 bg-sunken px-4 py-8">
      <div className="flex items-center justify-center gap-2 text-lg font-semibold"><BrandMark />{(await getTranslations('system'))('name')}</div>
      <Card className="w-96 max-w-full">
        <CardContent className="px-6 py-2"><SystemSignIn redirect={typeof redirect === 'string' ? redirect : ''} /></CardContent>
      </Card>
      <div className="flex justify-center gap-2">
        <LocaleSwitch />
        <ThemeSwitch initial={parseTheme((await cookies()).get('theme')?.value)} />
      </div>
    </main>
  );
}
