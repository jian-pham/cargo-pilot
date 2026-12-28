'use client';
import { type ReactNode, useMemo, useState } from 'react';
import { TabContext, type TabPlace } from '@/common/navigation/tab-context';

/** The screen scrolls; its dialogs and lists stand beside it, so they are not cut off, and are hidden with it. */
export function TabPanel({ place: { key, path, search, active, screen }, children }: { place: Omit<TabPlace, 'popups'>; children: ReactNode }) {
  const [popups, setPopups] = useState<HTMLElement | null>(null);
  const place = useMemo(() => ({ key, path, search, active, popups, screen }), [key, path, search, active, popups, screen]);
  return (
    <section role="tabpanel" hidden={!active} className="relative min-h-0 flex-1">
      {/* The animation starts again each time the section is shown. From above, so that nothing reaches below the page and brings a scrollbar. A screen asks how wide this is (`@md:`), never how wide the window is. */}
      <TabContext value={place}>
        <div className="
          @container h-full animate-in overflow-auto p-6 duration-200 ease-out fade-in-0 slide-in-from-top-2
          motion-reduce:animate-none
        ">{children}</div>
      </TabContext>
      <div ref={setPopups} data-popups />
    </section>
  );
}
