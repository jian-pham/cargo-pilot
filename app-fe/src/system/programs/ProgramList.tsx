'use client';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { ListWithPanel, RecordLink } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { plain } from '@/common/menu/tree';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms } from './hooks';
import { OnLabel } from './OnLabel';
import { ProgramPanel } from './ProgramPanel';
import type { Program } from './types';

/** What names a program. */
const CODE = /^[A-Z][A-Z0-9_]*$/;

/** Every program there is. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const query = usePrograms();
  const panel = useSystemPanel('programs', CODE);
  const all = query.data?.data;
  const found = useMemo(() => all && { data: all.filter((p) => plain([p.code, p.nameEn, p.nameVi].join(' ')).includes(plain(q))), meta: null }, [all, q]);
  const columns: ListColumn<Program>[] = [
    { key: 'code', header: system('code'), width: 160, cell: (p) => <RecordLink panel={panel} id={p.code}>{p.code}</RecordLink> },
    { key: 'nameEn', header: t('nameEn'), cell: (p) => p.nameEn },
    { key: 'nameVi', header: t('nameVi'), cell: (p) => p.nameVi },
    { key: 'controls', header: t('controls'), wrap: true, cell: (p) => p.controls.map(({ name }) => name).join(', ') },
    { key: 'packages', header: t('packages'), width: 110, cell: (p) => p.packages },
    { key: 'state', header: system('state'), width: 110, cell: (p) => <OnLabel on={p.active} /> },
  ];
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })} />
        <ListTable columns={columns} query={{ ...query, data: found }} rowKey={(p) => p.code} onOpen={(p) => panel.open(p.code)} empty={t('noMatch', { q })} />
      </Page>
    </ListWithPanel>
  );
}
