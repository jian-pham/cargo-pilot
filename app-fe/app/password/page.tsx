import { cookies } from 'next/headers';
import { parseTheme } from '@/common/components/preferences/theme';
import { UserPassword } from '@/modules/platform/sign-in/screens/UserPassword';
import { SignInFrame } from '@/modules/platform/sign-in/components/SignInFrame';

/** Where the link of a user leads. No choice of language here: it loads the page again, and the token of the link would be lost. */
export default async function PasswordPage() {
  return <SignInFrame theme={parseTheme((await cookies()).get('theme')?.value)}><UserPassword /></SignInFrame>;
}
