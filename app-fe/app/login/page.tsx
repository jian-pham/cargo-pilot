import { cookies } from 'next/headers';
import { safeRedirect } from '@/common/auth/redirect';
import { parseTheme } from '@/common/components/preferences/theme';
import { SignInScreen } from '@/modules/platform/sign-in/screens/SignInScreen';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[]; add?: string; ended?: string }> }) {
  const { redirect, add, ended } = await searchParams;
  return (
    <SignInScreen redirect={safeRedirect(typeof redirect === 'string' ? redirect : undefined)} add={add === '1'} ended={ended === '1'}
      theme={parseTheme((await cookies()).get('theme')?.value)} />
  );
}
