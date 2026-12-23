import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LANGUAGE_COOKIE, parseLanguage } from './common/navigation/address';
import { requestAddress } from './common/navigation/request';

/** The language of the address. The cookie decides only where the address has none: on the sign-in page. */
export default getRequestConfig(async () => {
  const locale = (await requestAddress()).language ?? parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value) ?? 'en';
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages: (await import(`../messages/${locale}.json`)).default };
});
