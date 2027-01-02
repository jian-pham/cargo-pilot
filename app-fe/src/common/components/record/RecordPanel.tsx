'use client';
import { PencilIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Loading } from '@/common/components/feedback/Loading';
import { PanelFooter } from '@/common/components/record/PanelButtons';
import { FailureNotice } from '@/common/components/feedback/SaveFailure';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';

export { ListWithPanel } from './ListWithPanel';

/** One more part of a record, such as its history. It is loaded when it is opened. `keep` it while it holds a form, so that a look at another part loses nothing. */
export type View = { key: string; name: string; content: ReactNode; keep?: boolean };
/** The tabs of a record that is not there yet, so that they stand above the loading sign from the start. */
export const waiting = (tabs: Record<string, string>): View[] => Object.entries(tabs).map(([key, name]) => ({ key, name, content: <Loading /> }));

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
      <div className="
        @container relative grid min-h-0 flex-1 content-start gap-4 overflow-auto p-5
        has-[>[data-loading]:only-child]:content-stretch
      "><PanelFooter value={footer}>{children}</PanelFooter></div>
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
