import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LANGUAGE_COOKIE, parseLanguage } from './common/navigation/address';
import { onSystemPage, requestLanguage } from './common/navigation/request';

/** Every messages/{locale}/{namespace}.json. The build finds them, so a new file needs no entry here. */
const files = import.meta.glob<Record<string, string>>('../messages/*/*.json', { eager: true, import: 'default' });
/** Sent only to the pages of system administrators, and nothing of the tenants' screens with them (ADR 0024). */
const systemFiles = import.meta.glob<Record<string, string>>('../messages/*/system/*.json', { eager: true, import: 'default' });
const SHARED = ['app', 'common', 'errors', 'failures', 'fieldErrors', 'link', 'logicOptions', 'login', 'menuEditor', 'password', 'rights', 'shortcuts', 'tabs', 'theme'];

function messagesOf(files: Record<string, Record<string, string>>, folder: string) {
  return Object.fromEntries(
    Object.entries(files)
      .filter(([path]) => path.startsWith(folder))
      .map(([path, texts]) => [path.slice(folder.length, -'.json'.length), texts]),
  );
}

/** The language of the address. The cookie decides only where the address has none: before signing in. */
export default getRequestConfig(async () => {
  const locale = (await requestLanguage()) ?? parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value) ?? 'en';
  const texts = messagesOf(files, `../messages/${locale}/`);
  const messages = (await onSystemPage())
    ? { ...Object.fromEntries(SHARED.map((name) => [name, texts[name]!])), ...messagesOf(systemFiles, `../messages/${locale}/system/`) }
    : texts;
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages };
});
