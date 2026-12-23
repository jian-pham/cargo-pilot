import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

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

/** The locale lives in a cookie: the URL is reserved for the account and the tab. */
export default getRequestConfig(async () => {
  const locale = (await cookies()).get('locale')?.value === 'vi' ? 'vi' : 'en';
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages: messagesOf(locale) };
});
