import { useTranslations } from 'next-intl';
import folders from '@/common/navigation/page-folders.json';

/** Where the page of a program is in the source of the frontend. It is only shown: `src/shell/pages.ts` says it, and a script makes the list from that. */
export function PageOf({ code }: { code: string }) {
  const t = useTranslations('programs');
  const folder = (folders as Record<string, string>)[code];
  return folder ? <span className="font-mono text-xs">{folder}</span> : <span className="text-muted-foreground">{t('noPage')}</span>;
}
