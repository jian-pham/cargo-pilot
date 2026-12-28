'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { cargoColumns } from '@/common/grid/columns';
import { PageButtons, useRowButtons } from '@/common/buttons/PageButtons';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useUserLimit, useUserList } from '../hooks';
import { UserPanel } from '../components/UserPanel';
import type { User } from '../types';

export function UserList({ search: address, can, buttons }: Pick<ScreenProps, 'search' | 'can' | 'buttons'>) {
  const t = useTranslations('user');
  const nav = useNavigate();
  const limit = useUserLimit().data?.data;
  const search = parseListSearch(address);
  const panel = useRecordPanel('ADM_ORG_USR', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_USR') + withOpen(formatListSearch(next), panel.id));
  const make = cargoColumns<User>(t);
  const columns: ListColumn<User>[] = [
    make.record('loginId'),
    make.text('displayName'),
    { key: 'office', header: t('office'), cell: (u) => u.office.name },
    { key: 'roles', header: t('roles'), cell: (u) => u.roles.map((role) => role.name).join(', ') },
    make.active((u) => u.active),
  ];
  const actions = useRecordActions<User>(panel, { id: (u) => u.id, more: useRowButtons(buttons) });
  return (
    <ListWithPanel panel={panel} record={<UserPanel panel={panel} can={can} buttons={buttons} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ ...search, q, page: 0 })}>
        {limit && <p className="self-center text-muted-foreground" data-testid="user-limit">{t('limit', limit)}</p>}
        <PageButtons place="LIST" buttons={buttons} />
        {can('user:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <CargoListGrid columns={columns} query={useUserList(search)} rowKey={(u) => u.id} actions={actions} onPage={(next) => setSearch({ ...search, ...next })} empty={t('noMatch', { q: search.q })} />
    </ListWithPanel>
  );
}
