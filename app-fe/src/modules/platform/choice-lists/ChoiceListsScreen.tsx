'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { statusOf, toneOf } from '@/common/api/http';
import { Loading } from '@/common/components/Loading';
import { Notice } from '@/common/components/Notice';
import { useTableEditing } from '@/common/grid/tableEditing';
import type { ScreenProps } from '@/common/navigation/page';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { ChoiceTable } from './ChoiceTable';
import { useChoiceLists, useSaveChoices } from './hooks';
import type { ChoiceList, ListChoice } from './types';

/** ADM_SYS_MCD: what the fields of this company offer. The lists come with the product, so only their choices are edited. */
export function ChoiceListsScreen({ can }: Pick<ScreenProps, 'can'>) {
  const t = useTranslations();
  const errorText = useErrorText();
  const { data, error, refetch } = useChoiceLists();
  if (!data) {
    return error == null ? <Loading />
      : <Notice tone={toneOf(statusOf(error))} status={statusOf(error)} action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{errorText.message(error)}</Notice>;
  }
  if (!data.data[0]) return <Card className="py-0"><Empty><EmptyDescription>{t('choiceList.noLists')}</EmptyDescription></Empty></Card>;
  return <Lists lists={data.data} first={data.data[0]} canWrite={can('choice-list:write')} />;
}

const rowKey = ({ id }: ListChoice) => (id > 0 ? String(id) : `new${id}`);

function Lists({ lists, first, canWrite }: { lists: ChoiceList[]; first: ChoiceList; canWrite: boolean }) {
  const t = useTranslations('choiceList');
  const common = useTranslations('common');
  // Not in the address: going back would leave a table with unsaved changes.
  const [chosen, choose] = useState(first.code);
  const list = lists.find(({ code }) => code === chosen) ?? first;
  const { mutateAsync: submit } = useSaveChoices(list.code);
  const table = useTableEditing<ListChoice>({ rowKey, submit, name: ({ code }) => code, canDelete: ({ product }) => !product });
  const waits = table.count > 0 || table.typing || table.sending;
  return (
    <div className="flex items-start gap-6 max-md:flex-col max-md:items-stretch">
      {/* A disabled button shows no hint of its own. */}
      <nav aria-label={t('lists')} title={waits ? common('saveFirst') : undefined} className="grid w-56 shrink-0 gap-1 max-md:w-full">
        {lists.map(({ code, name, kind }) => (
          <Button key={code} variant={code === list.code ? 'secondary' : 'ghost'} aria-current={code === list.code || undefined} data-testid={`list-${code}`} disabled={waits && code !== list.code}
            className="h-auto flex-col items-start gap-0 py-1.5 text-left whitespace-normal" onClick={() => choose(code)}>
            {name}
            <span className="text-xs text-muted-foreground">{t(`kinds.${kind}`)}</span>
          </Button>
        ))}
      </nav>
      <ChoiceTable list={list} table={table} canWrite={canWrite} />
    </div>
  );
}
