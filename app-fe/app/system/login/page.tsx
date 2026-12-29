import { LocaleSwitch } from '@/common/components/preferences/LocaleSwitch';
import { SystemSignIn } from '@/system/session/SystemSignIn';
import { PlainPage } from '@/system/shell/PlainPage';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const { redirect } = await searchParams;
  return <PlainPage preferences={<LocaleSwitch />}><SystemSignIn redirect={typeof redirect === 'string' ? redirect : ''} /></PlainPage>;
}
