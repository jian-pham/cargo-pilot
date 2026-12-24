import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/Notice';
import { Shell } from '@/shell/Shell';

/** A screen as the user sees it: with the menu and the tabs around it. The address of the story chooses the screen. */
export function ScreenInShell() {
  return <Shell slot={0} theme="light" wideMenu><div className="p-6"><Notice tone="error">{useTranslations('shell')('notFound')}</Notice></div></Shell>;
}

export const at = (tab: string, query: Record<string, string> = {}) => ({ nextjs: { appDirectory: true, navigation: { pathname: `/u/0/en${tab && `/${tab}`}`, query } } });
