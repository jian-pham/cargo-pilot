import { getTranslations } from 'next-intl/server';
import { LocaleSwitch } from '@/common/ui/LocaleSwitch';
import { SignInPanel } from '@/modules/platform/SignInPanel';
import { safeRedirect } from '@/common/auth/redirect';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[]; add?: string }> }) {
  const { redirect, add } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center bg-surface p-4">
      <div className="w-full max-w-sm rounded-lg border border-line bg-white p-6">
        <div className="mb-6 flex items-center justify-between">
          <strong className="text-lg text-brand">{(await getTranslations('app'))('name')}</strong>
          <LocaleSwitch />
        </div>
        <SignInPanel redirect={safeRedirect(typeof redirect === 'string' ? redirect : undefined)} add={add === '1'} />
      </div>
    </main>
  );
}
