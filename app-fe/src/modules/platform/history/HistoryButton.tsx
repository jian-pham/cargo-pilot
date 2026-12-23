'use client';
import { HistoryIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { showMoment } from '@/common/api/moment';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { Pager } from '@/common/components/Pager';
import { Button } from '@/common/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/common/ui/sheet';
import { Changes } from './Changes';
import { useHistory } from './hooks';
import { useProgramName } from './useProgramName';

/** The history of one record, in a panel at the side. `path` is the call of its own module, such as `/partners/5/history`. */
export function HistoryButton({ path, name }: { path: string; name: string }) {
  const t = useTranslations('history');
  return (
    <Sheet>
      <SheetTrigger render={<Button type="button" variant="outline" size="sm" data-testid="action-history" />}><HistoryIcon aria-hidden />{t('title')}</SheetTrigger>
      <SheetContent data-testid="history" className="data-[side=right]:sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t('title')}</SheetTitle>
          <SheetDescription>{name}</SheetDescription>
        </SheetHeader>
        <div className="grid min-h-0 content-start gap-4 overflow-auto px-4 pb-4"><History path={path} /></div>
      </SheetContent>
    </Sheet>
  );
}

function History({ path }: { path: string }) {
  const t = useTranslations('history');
  const errorText = useErrorText();
  const programName = useProgramName();
  const [page, setPage] = useState(0);
  const { data, error } = useHistory(path, page);
  if (error) return <Notice tone="error">{errorText.message(error)}</Notice>;
  if (!data) return <Loading />;
  if (data.data.length === 0) return <p className="text-muted-foreground">{t('noChanges')}</p>;
  return (
    <>
      <ol className="grid gap-4">
        {data.data.map((change) => (
          <li key={change.id} className="grid gap-1 border-b border-border pb-4 last:border-0">
            <p><span className="font-medium">{t(`changed.${change.action}`)}</span> · {change.userName ?? change.loginId}</p>
            <p className="text-muted-foreground">
              {[showMoment(change.at), programName(change.screen), `${change.apiMethod ?? ''} ${change.apiPath ?? ''}`.trim()].filter(Boolean).join(' · ')}
            </p>
            <Changes change={change} />
          </li>
        ))}
      </ol>
      {data.meta && data.meta.total > data.meta.size && <Pager meta={data.meta} onPage={setPage} />}
    </>
  );
}
