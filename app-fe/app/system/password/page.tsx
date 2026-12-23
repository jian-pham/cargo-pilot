import { PlainPage } from '@/system/password/PlainPage';
import { SystemPassword } from '@/system/password/SystemPassword';

/** No choice of language here: it loads the page again, and the token of the link would be lost. */
export default function PasswordPage() {
  return <PlainPage><SystemPassword /></PlainPage>;
}
