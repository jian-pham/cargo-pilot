import { useLocale, useTranslations } from 'next-intl';
import { formatAddress, parseLanguage, shownCode } from '@/common/navigation/address';
import DECLARED from '@/common/navigation/page-ids.json';
import type { Program } from '../types';

/** The codes that this version of the frontend has a page for. `src/shell/pages.ts` declares them, and a script makes the list from it. */
const PAGE_CODES: string[] = DECLARED;

/**
 * The address of a program on the tenants' site, as a link that opens it there in a new tab. Without a url that is its code. One that is not saved
 * has no address yet. Where this version has no page the link is marked: it leads to "not found".
 */
export function UrlLink({ program, saved }: { program: Program; saved: boolean }) {
  const t = useTranslations('programs');
  const language = parseLanguage(useLocale());
  const tab = program.url ?? shownCode(program);
  if (!saved) return <span className="font-mono text-xs">{program.url}</span>;
  const missing = !PAGE_CODES.includes(shownCode(program));
  return (
    <a href={formatAddress({ account: 0, language, tab })} target="_blank" rel="noreferrer" title={t(missing ? 'pageUnknown' : 'openPage')} data-missing={missing || undefined}
      // The second click of a double click, which edits the cell, opens no second tab.
      onClick={(e) => { if (e.detail > 1) e.preventDefault(); }} className="
        font-mono text-xs text-primary underline underline-offset-2
        data-missing:text-warning
      ">{tab}</a>
  );
}
