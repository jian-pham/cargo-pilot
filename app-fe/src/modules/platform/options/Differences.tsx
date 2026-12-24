'use client';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { DownloadCurrent } from './DownloadCurrent';
import type { Compared, OptionValue } from './types';

/** What would change, before anything does. The options of today can be kept as a file first. */
export function Differences({ compared: { differences, leftOut } }: { compared: Compared }) {
  const t = useTranslations('option');
  const shown = (value: OptionValue | null) => (value === null ? t('noOwnValue') : typeof value === 'boolean' ? t(value ? 'yes' : 'no') : String(value));
  return (
    <div className="grid gap-3" data-testid="differences">
      {differences.length === 0 ? <p className="text-muted-foreground">{t('nothingChanges')}</p> : (
        <ul className="grid gap-2">
          {differences.map(({ place, placeLabel, name, label, now, then }) => (
            <li key={`${place} ${name}`} className="border-b border-border pb-2 last:border-0">
              <div className="font-medium">{label} · {placeLabel}</div>
              <div>{t('nowThen', { now: shown(now), then: shown(then) })}</div>
            </li>
          ))}
        </ul>
      )}
      {leftOut.length > 0 && <Notice tone="warning">{t('leftOut', { options: leftOut.join(', ') })}</Notice>}
      {differences.length > 0 && <div><DownloadCurrent label={t('downloadCurrent')} testId="action-download-current" variant="link" /></div>}
    </div>
  );
}
