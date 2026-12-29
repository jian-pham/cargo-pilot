'use client';
import { useTranslations } from 'next-intl';
import { Fragment, type MouseEvent, type ReactNode } from 'react';
import { InPanelContext } from '@/common/navigation/unsaved';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { cn } from 'cn';
import { ConfirmDialog } from '../feedback/ConfirmDialog';

/**
 * A list, and the side panel with the record that is open. The panel is as high as the tab and slides in at its right edge, over
 * the list, which keeps its width. Only its close button closes it. In a narrow place it covers the whole list: a strip of it would be of no use.
 *
 * `wide` is for a record with much to set, so far only a program: the panel takes half of the page, and a click on the list closes it too.
 */
export function ListWithPanel({ panel, record, wide = false, children }: { panel: PanelState; record: ReactNode; wide?: boolean; children: ReactNode }) {
  const t = useTranslations('common');
  // Menus and dialogs of the list stand outside of it in the document, although React passes their clicks on.
  const closeBeside = (e: MouseEvent<HTMLElement>) => { if (e.target instanceof Node && e.currentTarget.contains(e.target)) panel.close(); };
  return (
    <div className="@container absolute inset-0 overflow-hidden">
      <div data-testid="list-of-panel" className="@container size-full overflow-auto p-6" onClickCapture={wide && panel.id ? closeBeside : undefined}><div className="
        grid grid-cols-1 gap-4
      ">{children}</div></div>
      {/* The frame stays when another record is opened, so it slides in only once. */}
      {panel.id && (
        <aside data-testid="record-panel" className={cn(`
          absolute inset-y-0 right-0 z-10 w-lg max-w-full border-l border-border bg-card shadow-popover transition duration-200 ease-out
          motion-reduce:transition-none
          @max-3xl:w-full @max-3xl:border-l-0
          starting:translate-x-full
        `, wide && 'w-1/2 min-w-[min(100%,32rem)]')}><InPanelContext value><Fragment key={panel.key}>{record}</Fragment></InPanelContext></aside>
      )}
      <ConfirmDialog open={panel.asking} title={t('leaveTitle')} text={t('leaveText')} action={t('leave')} onCancel={panel.stay} onConfirm={panel.leave} />
    </div>
  );
}
