import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LANGUAGE_COOKIE, parseLanguage } from '@/common/navigation/address';

const shared = import.meta.glob<Record<string, string>>('../../messages/*/*.json', { eager: true, import: 'default' });
const own = import.meta.glob<Record<string, string>>('../../messages/*/system/*.json', { eager: true, import: 'default' });
/** The texts of src/common, and nothing of the customers' screens. */
const SHARED = ['app', 'common', 'errors', 'fieldErrors', 'login', 'theme'];

/** The language is in the cookie only: these addresses have none. */
export default getRequestConfig(async () => {
  const locale = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value) ?? 'en';
  const texts = [
    ...SHARED.map((name) => [name, shared[`../../messages/${locale}/${name}.json`]]),
    ...Object.entries(own).filter(([path]) => path.startsWith(`../../messages/${locale}/`)).map(([path, file]) => [path.split('/').at(-1)!.slice(0, -'.json'.length), file]),
  ];
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages: Object.fromEntries(texts) };
});
