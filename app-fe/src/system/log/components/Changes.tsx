import { useTranslations } from 'next-intl';
import { showDate } from '@/common/form/date';
import { STATES } from '../../shell/StateLabel';
import type { LogLine } from '../types';

/** They say which record was changed, so they show although they stayed the same. */
const NAMES_RECORD = ['code', 'loginId'];

/** The values of a log line, such as `State: Active → Suspended`. Those that did not change are left out. */
export function Changes({ line: { before, after } }: { line: LogLine }) {
  const t = useTranslations('log');
  const system = useTranslations('system');
  const show = (key: string, value: unknown) => {
    if (value === null || value === undefined || value === '') return '–';
    if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
    return key === 'state' && (STATES as readonly string[]).includes(String(value)) ? system(String(value)) : showDate(String(value));
  };
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .filter((key) => !before || before[key] !== after?.[key] || NAMES_RECORD.includes(key));
  return keys.map((key, i) => {
    const from = before?.[key];
    const to = after?.[key];
    return (
      <span key={key}>
        {i > 0 && '; '}<span className="text-muted-foreground">{t.has(`fields.${key}`) ? t(`fields.${key}`) : key}:</span>
        {' '}{before && from !== to ? `${show(key, from)} → ${show(key, to)}` : show(key, to)}
      </span>
    );
  });
}
