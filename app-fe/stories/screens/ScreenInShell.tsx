import { UnknownScreen } from '@/shell/Missing';
import { Shell } from '@/shell/Shell';

/** A screen as the user sees it: with the menu and the tabs around it. The address of the story chooses the screen. */
export function ScreenInShell() {
  return <Shell slot={0} theme="light" wideMenu><UnknownScreen /></Shell>;
}

export const at = (tab: string, query: Record<string, string> = {}) => ({ nextjs: { appDirectory: true, navigation: { pathname: `/u/0/en${tab && `/${tab}`}`, query } } });
