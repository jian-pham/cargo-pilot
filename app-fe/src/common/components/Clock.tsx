'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

/** What the clock of that place shows now, so that a wrong choice is seen at once. */
export function Clock({ zone }: { zone: string }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="text-muted-foreground" data-testid="time-there">
      {t('timeThere', { time: new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now) })}
    </p>
  );
}
