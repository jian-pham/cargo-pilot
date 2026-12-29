import { LocaleSwitch } from '@/common/components/preferences/LocaleSwitch';
import type { Theme } from '@/common/components/preferences/theme';
import { SignInFrame } from '../components/SignInFrame';
import { SignInPanel } from '../components/SignInPanel';

/** The whole page at /login. The page itself only reads the address and the cookies. */
export const SignInScreen = ({ redirect, add, ended = false, theme }: { redirect: string; add: boolean; ended?: boolean; theme: Theme }) =>
  <SignInFrame theme={theme} preferences={<LocaleSwitch />}><SignInPanel redirect={redirect} add={add} ended={ended} /></SignInFrame>;
