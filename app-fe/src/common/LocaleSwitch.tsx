'use client';
import { useLocale, useTranslations } from 'next-intl';

export function LocaleSwitch() {
  const locale = useLocale();
  return (
    <select
      aria-label={useTranslations('shell')('language')}
      value={locale}
      onChange={(e) => {
        document.cookie = `locale=${e.target.value}; Path=/; Max-Age=31536000; SameSite=Lax`;
        location.reload();
      }}
      className="h-9 rounded-md border border-line bg-white px-2"
    >
      <option value="en">English</option>
      <option value="vi">Tiếng Việt</option>
    </select>
  );
}
