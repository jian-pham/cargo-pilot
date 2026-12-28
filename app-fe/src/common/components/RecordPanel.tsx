'use client';
import { PencilIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, type MouseEvent, type ReactNode, useState } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { PanelFooter } from '@/common/components/PanelButtons';
import { FailureNotice } from '@/common/components/SaveFailure';
import { InPanelContext } from '@/common/navigation/unsaved';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { cn } from 'cn';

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

/** One more part of a record, such as its history. It is loaded when it is opened. `keep` it while it holds a form, so that a look at another part loses nothing. */
export type View = { key: string; name: string; content: ReactNode; keep?: boolean };
type Props = {
  panel: PanelState;
  title: string;
  /** Under the title, such as the name that belongs to the code. */
  note?: string;
  status?: ReactNode;
  /** The record is shown as it was read before, because asking for it again failed so. */
  failure?: unknown;
  /** Leave it out for whoever may only read, and while the form is open. */
  onEdit?: () => void;
  /** Beside the details, which are the children. */
  views?: View[];
  children: ReactNode;
};

/**
 * The record in the side panel: first to read, with a button to change it, and one tab for each part. Title, tabs and buttons stay while
 * the rest scrolls. Whatever a part can do stands in `PanelButtons`.
 */
export function RecordPanel({ panel, title, note, status, failure, onEdit, views = [], children }: Props) {
  const t = useTranslations('common');
  const failures = useTranslations('failures');
  const view = views.some(({ key }) => key === panel.view) ? panel.view : 'details';
  const edit = onEdit && <Button data-testid="action-edit" onClick={onEdit}><PencilIcon aria-hidden />{t('edit')}</Button>;
  const details = <>{failure != null && <FailureNotice error={failure} before={failures('notRefreshed')} />}{children}</>;
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-start gap-3 border-b border-border bg-sunken px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><h2 className="truncate text-base font-semibold">{title}</h2>{status}</div>
          {note && <p className="truncate text-muted-foreground">{note}</p>}
        </div>
        <Button variant="ghost" size="icon-sm" data-testid="action-close-panel" aria-label={t('close')} onClick={panel.close}><XIcon aria-hidden /></Button>
      </header>
      {views.length === 0 ? <div className="flex min-h-0 flex-1 flex-col"><Part last={edit}>{details}</Part></div> : (
        <Tabs value={view} onValueChange={(next) => panel.show(String(next))} className="min-h-0 flex-1 gap-0">
          {/* The line under the chosen tab stays inside the strip: below it, the strip would scroll up and down. */}
          <TabsList variant="line" className="h-10 w-full shrink-0 justify-start overflow-x-auto border-b border-border px-4">
            {[{ key: 'details', name: t('details') }, ...views].map(({ key, name }) => <TabsTrigger key={key} value={key} data-testid={`view-${key}`} className="
              flex-none px-2
              group-data-horizontal/tabs:after:bottom-[-4px]
            ">{name}</TabsTrigger>)}
          </TabsList>
          {/* Kept, so that a half-typed form survives a look at the history. */}
          <TabsContent value="details" keepMounted className="flex min-h-0 flex-col data-hidden:hidden"><Part last={edit}>{details}</Part></TabsContent>
          {views.map(({ key, content, keep }) => <TabsContent key={key} value={key} keepMounted={keep} className="
            flex min-h-0 flex-col
            data-hidden:hidden
          "><Part>{content}</Part></TabsContent>)}
        </Tabs>
      )}
    </div>
  );
}

/** One part of the record, with its own buttons below it, so they are hidden with it. `last` stands at the far right. */
function Part({ last, children }: { last?: ReactNode; children: ReactNode }) {
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  return (
    <>
      <div className="@container grid min-h-0 flex-1 content-start gap-4 overflow-auto p-5"><PanelFooter value={footer}>{children}</PanelFooter></div>
      <footer data-testid="panel-buttons" className="
        flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-card px-5 py-3
        not-has-[button]:hidden
      ">
        <div ref={setFooter} className="contents" />
        {last}
      </footer>
    </>
  );
}
