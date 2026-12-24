'use client';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { ListWithPanel } from '@/common/components/RecordPanel';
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
  const make = cargoColumns<Program>(t);
  const columns: ListColumn<Program>[] = [
    make.record('code', { header: system('code'), width: 160 }),
    make.text('nameEn'),
    make.text('nameVi'),
    { key: 'controls', header: t('controls'), wrap: true, cell: (p) => p.controls.map(({ name }) => name).join(', ') },
    { key: 'packages', header: t('packages'), width: 130, cell: (p) => (p.sold ? p.packages : t('everyCompany')) },
    { key: 'state', header: system('state'), width: 110, cell: (p) => <OnLabel on={p.active} /> },
  ];
  const actions = useRecordActions<Program>(panel, { id: (p) => p.code, name: (p) => p.code, canEdit: () => true });
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })} />
        <CargoListGrid columns={columns} query={{ ...query, data: found }} rowKey={(p) => p.code} actions={actions} empty={t('noMatch', { q })} />
      </Page>
    </ListWithPanel>
  );
}
