import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandMark, SignInArt } from '@/common/art/SignInArt';
import { LocaleSwitch } from '@/common/components/LocaleSwitch';
import type { Theme } from '@/common/components/theme';
import { ThemeSwitch } from '@/common/components/ThemeSwitch';
import { Card, CardContent } from '@/common/ui/card';
import { SignInPanel } from './SignInPanel';

/** The whole page at /login. The page itself only reads the address and the cookies. */
export const SignInScreen = ({ redirect, add, theme }: { redirect: string; add: boolean; theme: Theme }) =>
  <SignInFrame theme={theme} preferences={<LocaleSwitch />}><SignInPanel redirect={redirect} add={add} /></SignInFrame>;

/** Around the pages of a company's users who are not signed in. */
export function SignInFrame({ theme, preferences, children }: { theme: Theme; preferences?: ReactNode; children: ReactNode }) {
  const name = useTranslations('app')('name');
  return (
    <div className="grid min-h-dvh bg-sunken lg:grid-cols-[5fr_7fr]">
      <div className="relative hidden overflow-hidden border-r border-border bg-selected lg:block"><SignInArt /></div>
      <main className="mx-auto flex w-full max-w-108 flex-col justify-center gap-6 px-4 py-8">
        <div className="flex items-center justify-center gap-2 text-lg font-semibold">
          <BrandMark />
          {name}
        </div>
        <Card>
          <CardContent className="px-6 py-2">
            {children}
          </CardContent>
        </Card>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {preferences}
          <ThemeSwitch initial={theme} />
        </div>
      </main>
    </div>
  );
}
