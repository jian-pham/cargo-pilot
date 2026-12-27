import { useTranslations } from 'next-intl';
import DECLARED from '@/common/navigation/page-folders.json';

/** The pages that this version of the frontend has. `src/shell/pages.ts` declares them, and a script makes the list from it. */
export const PAGE_NAMES: string[] = DECLARED;

/** The page that is set for a program. One that this version does not have is marked: whoever opens the program gets "not found". */
export function PageOf({ page }: { page: string | null }) {
  const t = useTranslations('programs');
  if (!page) return <span className="text-muted-foreground">{t('noPage')}</span>;
  const missing = !PAGE_NAMES.includes(page);
  return <span title={missing ? t('pageUnknown') : undefined} data-missing={missing || undefined} className="
    font-mono text-xs
    data-missing:text-warning
  ">{page}</span>;
}

/** What the address shows. Without one that is the code. */
export function UrlOf({ url }: { url: string | null }) {
  const t = useTranslations('programs');
  return url ? <span className="font-mono text-xs">{url}</span> : <span className="text-muted-foreground">{t('noUrl')}</span>;
}
