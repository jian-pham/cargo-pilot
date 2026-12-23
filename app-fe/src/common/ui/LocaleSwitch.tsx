'use client';
import { useLocale, useTranslations } from 'next-intl';
import { inLanguage, type Language, LANGUAGE_COOKIE } from '../navigation/address';

export function LocaleSwitch() {
  const locale = useLocale();
  return (
    <select
      aria-label={useTranslations('shell')('language')}
      value={locale}
      onChange={(e) => {
        const language = e.target.value as Language;
        document.cookie = `${LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
        location.assign(inLanguage(location.pathname + location.search, language));
      }}
      className="h-9 rounded-md border border-border bg-background px-2"
    >
      <option value="en">English</option>
      <option value="vi">Tiếng Việt</option>
    </select>
  );
}
