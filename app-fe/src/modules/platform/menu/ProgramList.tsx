'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ListTreeIcon } from 'lucide-react';
import { useMemo } from 'react';
import { api } from '@/common/api/client';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/RowMenu';
import { cargoColumns } from '@/common/grid/columns';
import { SearchForm } from '@/common/form/SearchForm';
import { inOrder, usePlaces } from '@/common/menu/places';
import { idOf, plain } from '@/common/menu/tree';
import { formatListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useAppContext } from '../hooks';
import type { Program } from '../types';
import { boughtQuery } from './queries';

/** ADM_MNU_PGM: the screens that the company bought, only to read. The list comes whole, so it is searched here. */
export function ProgramList({ search: address }: Pick<ScreenProps, 'search'>) {
  const t = useTranslations('program');
  const common = useTranslations('common');
  const nav = useNavigate();
  const { q } = parseListSearch(address);
  const query = useQuery(boughtQuery(api.get));
  const all = query.data?.data;
  const places = usePlaces(api);
  const found = useMemo(
    () => all && { data: inOrder(all, places).filter((p) => plain([p.code, p.name, p.group.name, p.area.name].join(' ')).includes(plain(q))), meta: null },
    [all, places, q],
  );
  const make = cargoColumns<Program>(t);
  const columns: ListColumn<Program>[] = [
    { key: 'index', header: common('index'), width: 80, cell: (p) => places?.get(p.code)?.number },
    make.text('code', { width: 150 }),
    make.text('name'),
    { key: 'place', header: t('place'), cell: (p) => `${p.area.name} › ${p.group.name}` },
    { key: 'controls', header: t('controls'), wrap: true, cell: (p) => p.controls.map(({ name }) => name).join(', ') },
  ];
  const seesMenu = useAppContext({ refetchOnMount: false }).data?.data.programs.some(({ code }) => code === 'ADM_MNU_MST');
  const inMenu = ({ code }: Program) => tabName('ADM_MNU_MST') + withOpen('', idOf({ kind: 'PROGRAM', code }));
  const actions: RowActions<Program> = {
    name: (p) => p.name,
    of: (p) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, href: nav.href(inMenu(p)), run: () => nav.push(inMenu(p)) }],
  };
  return (
    <div className="grid gap-4">
      <SearchForm q={q} onSearch={(next) => nav.push(tabName('ADM_MNU_PGM') + formatListSearch({ q: next, page: 0 }))} />
      <CargoListGrid columns={columns} query={{ ...query, data: found }} rowKey={(p) => p.code} actions={seesMenu ? actions : undefined} empty={t('noMatch', { q })} />
    </div>
  );
}
