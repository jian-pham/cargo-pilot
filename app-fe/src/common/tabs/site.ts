import type { QueryKey } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Tab } from '@/common/navigation/tabs';

/** What a site puts into its tabs: that of the tenants, and that of system administrators. */
export type TabSite = {
  /** Whose tabs these are. They are kept under this name over a reload. */
  owner: string;
  /** The tab that is left when the last one is closed. */
  home: string;
  isKnown: (path: string) => boolean;
  /** Whether this user may open it. */
  isAllowed: (path: string) => boolean;
  /** Without the number of a copy. */
  title: (tab: Tab) => string;
  /** The code under which the settings of a screen are kept, or null. */
  screen: (path: string) => string | null;
  /**
   * What the site loads outside the tabs and their screens are drawn from, such as the rights and buttons of this user. Refreshing a tab loads
   * it again too. What a screen loads itself needs no line here: that is found out.
   */
  around: QueryKey[];
  /** The screen of a tab. The same function until something around the tabs changes: another one draws the screens of all of them again. */
  draw: (tab: Tab) => ReactNode;
};
