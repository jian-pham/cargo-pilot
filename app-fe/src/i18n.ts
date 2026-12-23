import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LANGUAGE_COOKIE, parseLanguage } from './common/navigation/address';
import { requestAddress } from './common/navigation/request';

/** Every messages/{locale}/{namespace}.json. The build finds them, so a new file needs no entry here. */
const files = import.meta.glob<Record<string, string>>('../messages/*/*.json', { eager: true, import: 'default' });

function messagesOf(locale: string) {
  const folder = `../messages/${locale}/`;
  return Object.fromEntries(
    Object.entries(files)
      .filter(([path]) => path.startsWith(folder))
      .map(([path, texts]) => [path.slice(folder.length, -'.json'.length), texts]),
  );
}

/** The language of the address. The cookie decides only where the address has none: on the sign-in page. */
export default getRequestConfig(async () => {
  const locale = (await requestAddress()).language ?? parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value) ?? 'en';
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages: messagesOf(locale) };
});
