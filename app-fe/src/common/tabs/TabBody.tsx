'use client';
import { memo } from 'react';
import type { Tab } from '@/common/navigation/tabs';
import type { TabSite } from './site';

/** The screen of a tab. Every change of the address draws the strip of tabs anew, and without `memo` the screens of all open tabs with it, also the hidden ones. */
export const TabBody = memo(function TabBody({ tab, draw }: { tab: Tab; draw: TabSite['draw'] }) {
  return draw(tab);
});
