'use client';
import { PencilIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, Fragment, type ReactNode } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { isPlainClick } from '@/common/navigation/links';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';

/** Changes when another record is open or was refused: the list then stops marking the row that was pressed. */
export const PanelAnswer = createContext('');

/**
 * A list, and the side panel with the record that is open. The panel is as high as the tab and slides in at its right edge, over
 * the list, which keeps its width. The rows beside it can still be clicked.
 */
export function ListWithPanel({ panel, record, children }: { panel: PanelState; record: ReactNode; children: ReactNode }) {
  const t = useTranslations('common');
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="size-full overflow-auto p-6"><div className="grid gap-4"><PanelAnswer value={`${panel.asking} ${panel.id}`}>{children}</PanelAnswer></div></div>
      {/* The frame stays when another record is opened, so it slides in only once. */}
      {panel.id && (
        <aside data-testid="record-panel" className="
          absolute inset-y-0 right-0 z-10 w-lg max-w-full border-l border-border bg-card shadow-popover transition duration-200 ease-out
          motion-reduce:transition-none
          starting:translate-x-full
        "><Fragment key={panel.key}>{record}</Fragment></aside>
      )}
      <ConfirmDialog open={panel.asking} title={t('leaveTitle')} text={t('leaveText')} action={t('leave')} onCancel={panel.stay} onConfirm={panel.leave} />
    </div>
  );
}

/** What names a record in its list. The row of the open one is marked, see grid.css. */
export const RecordLink = ({ panel, id, children }: { panel: PanelState; id: string | number; children: ReactNode }) => (
  <a href={panel.href(id)} onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); panel.open(id); } }} aria-current={panel.id === String(id) || undefined} className="
    font-medium text-primary
    hover:underline
  ">{children}</a>
);

/** One more part of a record, such as its history. It is loaded when it is opened. `keep` it while it holds a form, so that a look at another part loses nothing. */
export type View = { key: string; name: string; content: ReactNode; keep?: boolean };
type Props = {
  panel: PanelState;
  title: string;
  /** Under the title, such as the name that belongs to the code. */
  note?: string;
  status?: ReactNode;
  actions?: ReactNode;
  /** Leave it out for whoever may only read, and while the form is open. */
  onEdit?: () => void;
  /** Beside the details, which are the children. */
  views?: View[];
  children: ReactNode;
};

/** The record in the side panel: first to read, with a pencil to change it, and one tab for each part. Title and tabs stay while the rest scrolls. */
export function RecordPanel({ panel, title, note, status, actions, onEdit, views = [], children }: Props) {
  const t = useTranslations('common');
  const view = views.some(({ key }) => key === panel.view) ? panel.view : 'details';
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-start gap-3 border-b border-border bg-sunken px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><h2 className="truncate text-base font-semibold">{title}</h2>{status}</div>
          {note && <p className="truncate text-muted-foreground">{note}</p>}
        </div>
        <div className="flex gap-1">
          {actions}
          {onEdit && (
            <Button variant="ghost" size="icon-sm" data-testid="action-edit" aria-label={t('edit')} onClick={() => { panel.show('details'); onEdit(); }}>
              <PencilIcon aria-hidden />
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" data-testid="action-close-panel" aria-label={t('close')} onClick={panel.close}><XIcon aria-hidden /></Button>
        </div>
      </header>
      {views.length === 0 ? <div className="grid min-h-0 flex-1 content-start gap-4 overflow-auto p-5">{children}</div> : (
        <Tabs value={view} onValueChange={(next) => panel.show(String(next))} className="min-h-0 flex-1 gap-0">
          <TabsList variant="line" className="h-10 w-full shrink-0 justify-start overflow-x-auto border-b border-border px-4">
            {[{ key: 'details', name: t('details') }, ...views].map(({ key, name }) => <TabsTrigger key={key} value={key} data-testid={`view-${key}`} className="
              flex-none px-2
            ">{name}</TabsTrigger>)}
          </TabsList>
          {/* Kept, so that a half-typed form survives a look at the history. */}
          <TabsContent value="details" keepMounted className="grid min-h-0 content-start gap-4 overflow-auto p-5 data-hidden:hidden">{children}</TabsContent>
          {views.map(({ key, content, keep }) => <TabsContent key={key} value={key} keepMounted={keep} className="
            grid min-h-0 content-start gap-4 overflow-auto p-5
            data-hidden:hidden
          ">{content}</TabsContent>)}
        </Tabs>
      )}
    </div>
  );
}
