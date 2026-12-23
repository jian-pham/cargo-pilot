import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

/** The locale lives in a cookie: the URL is reserved for the account and the tab. */
export default getRequestConfig(async () => {
  const locale = (await cookies()).get('locale')?.value === 'vi' ? 'vi' : 'en';
  return { locale, timeZone: 'Asia/Ho_Chi_Minh', messages: (await import(`../messages/${locale}.json`)).default };
});
