'use client';
import { PencilIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { AppLink } from '@/common/navigation/links';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/common/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';

/** A list, and beside it the record that is open. On a narrow window the record stands above the list. */
export function ListWithPanel({ panel, record, children }: { panel: PanelState; record: ReactNode; children: ReactNode }) {
  const t = useTranslations('common');
  return (
    <div className="flex flex-col-reverse items-start gap-6 xl:flex-row">
      <div className="grid w-full min-w-0 flex-1 gap-4">{children}</div>
      {panel.id && <Fragment key={panel.key}>{record}</Fragment>}
      <ConfirmDialog open={panel.asking} title={t('leaveTitle')} text={t('leaveText')} action={t('leave')} onCancel={panel.stay} onConfirm={panel.leave} />
    </div>
  );
}

/** What names a record in its list. The row of the open one is marked, see grid.css. */
export const RecordLink = ({ panel, id, children }: { panel: PanelState; id: number; children: ReactNode }) => (
  <AppLink href={panel.href(id)} aria-current={panel.id === String(id) || undefined} className="font-medium text-primary hover:underline">{children}</AppLink>
);

/** One more part of a record, such as its history. It is loaded when it is opened. */
export type View = { key: string; name: string; content: ReactNode };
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

/** The record beside its list: first to read, with a pencil to change it, and one tab for each part. */
export function RecordPanel({ panel, title, note, status, actions, onEdit, views = [], children }: Props) {
  const t = useTranslations('common');
  const view = views.some(({ key }) => key === panel.view) ? panel.view : 'details';
  return (
    <Card role="complementary" aria-label={title} data-testid="record-panel" className="w-full shrink-0 xl:sticky xl:top-0 xl:w-md">
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-2"><h2 className="truncate">{title}</h2>{status}</CardTitle>
        {note && <CardDescription>{note}</CardDescription>}
        <CardAction className="flex gap-1">
          {actions}
          {onEdit && (
            <Button variant="ghost" size="icon-sm" data-testid="action-edit" aria-label={t('edit')} onClick={() => { panel.show('details'); onEdit(); }}>
              <PencilIcon aria-hidden />
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" data-testid="action-close-panel" aria-label={t('close')} onClick={panel.close}><XIcon aria-hidden /></Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {views.length === 0 ? <div className="grid gap-4">{children}</div> : (
          <Tabs value={view} onValueChange={(next) => panel.show(String(next))} className="gap-4">
            <TabsList variant="line" className="w-full justify-start border-b border-border">
              {[{ key: 'details', name: t('details') }, ...views].map(({ key, name }) => <TabsTrigger key={key} value={key} data-testid={`view-${key}`} className="
                flex-none
              ">{name}</TabsTrigger>)}
            </TabsList>
            {/* Kept, so that a half-typed form survives a look at the history. */}
            <TabsContent value="details" keepMounted className="grid gap-4 data-hidden:hidden">{children}</TabsContent>
            {views.map(({ key, content }) => <TabsContent key={key} value={key} className="grid gap-4">{content}</TabsContent>)}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
