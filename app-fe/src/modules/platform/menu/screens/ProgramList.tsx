'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ListTreeIcon } from 'lucide-react';
import { useMemo } from 'react';
import { api } from '@/common/api/client';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { SearchForm } from '@/common/form/SearchForm';
import { useMenuNodes } from '@/common/menu/hooks';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { idOf } from '@/common/menu/tree';
import { TreeName } from '@/common/menu/TreeName';
import { useLevels } from '@/common/menu/useLevels';
import { formatListSearch, parseListSearch, shownCode, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useAppContext } from '../../hooks';
import type { Program } from '../../types';
import { boughtQuery } from '../queries';

type Row = ProgramRow<Program>;

/** ADM_MNU_PGM: the screens that the company bought, below their area and group, only to read. The list comes whole, so it is searched here. */
export function ProgramList({ search: address }: Pick<ScreenProps, 'search'>) {
  const t = useTranslations('program');
  const nav = useNavigate();
  const { q } = parseListSearch(address);
  const query = useQuery(boughtQuery(api.get));
  const all = query.data?.data;
  const menu = useMenuNodes(api);
  // Without the menu the programs are still there, only not as a tree.
  const nodes = useMemo(() => (all && menu.data ? holding(menu.data.data, all) : menu.isError ? [] : undefined), [all, menu.data, menu.isError]);
  const { open, flip } = useLevels(nodes, undefined);
  const rows = useMemo(() => all && nodes && { data: programRows(all, nodes, open, q), meta: null }, [all, nodes, open, q]);
  const columns: ListColumn<Row>[] = [
    { key: 'name', header: t('name'), minWidth: 260, cell: (row) => <TreeName row={row} onFlip={flip} /> },
    { key: 'code', header: t('code'), width: 150, cell: ({ node }) => shownCode(node) },
    { key: 'controls', header: t('controls'), wrap: true, cell: ({ program }) => program?.controls.map(({ name }) => name).join(', ') },
  ];
  const seesMenu = useAppContext({ refetchOnMount: false }).data?.data.programs.some(({ code }) => code === 'ADM_MNU_MST');
  const inMenu = (code: string) => tabName('ADM_MNU_MST') + withOpen('', idOf({ kind: 'PROGRAM', code }));
  const actions: RowActions<Row> = {
    flip: ({ node, program }) => (program ? undefined : () => flip(node)),
    of: ({ program }) => (program && seesMenu ? [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(inMenu(program.code)) }] : []),
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      <SearchForm q={q} onSearch={(next) => nav.push(tabName('ADM_MNU_PGM') + formatListSearch({ q: next, page: 0 }))} />
      <CargoListGrid columns={columns} query={{ ...query, data: rows }} rowKey={programKey} actions={actions} empty={t('noMatch', { q })} />
    </div>
  );
}
