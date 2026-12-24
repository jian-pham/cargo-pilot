'use client';
import { useTranslations } from 'next-intl';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { NewButton } from '@/common/components/NewButton';
import { ListWithPanel, RecordLink } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName, withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useUserLimit, useUserList } from './hooks';
import { UserPanel } from './UserPanel';
import type { User } from './types';

export function UserList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('user');
  const nav = useNavigate();
  const limit = useUserLimit().data?.data;
  const search = parseListSearch(address);
  const panel = useRecordPanel('ADM_ORG_USR', address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_USR') + withOpen(formatListSearch(next), panel.id));
  const columns: ListColumn<User>[] = [
    { key: 'loginId', header: t('loginId'), cell: (u) => <RecordLink panel={panel} id={u.id}>{u.loginId}</RecordLink> },
    { key: 'displayName', header: t('displayName'), cell: (u) => u.displayName },
    { key: 'office', header: t('office'), cell: (u) => u.office.name },
    { key: 'roles', header: t('roles'), cell: (u) => u.roles.map((role) => role.name).join(', ') },
    { key: 'status', header: t('status'), cell: (u) => <StatusLabel tone={u.active ? 'success' : 'neutral'}>{t(u.active ? 'active' : 'inactive')}</StatusLabel> },
  ];
  return (
    <ListWithPanel panel={panel} record={<UserPanel panel={panel} can={can} />}>
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {limit && <p className="self-center text-muted-foreground" data-testid="user-limit">{t('limit', limit)}</p>}
        {can('user:write') && <NewButton onClick={() => panel.open('new')} />}
      </SearchForm>
      <ListTable columns={columns} query={useUserList(search)} rowKey={(u) => u.id} onOpen={(u) => panel.open(u.id)} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </ListWithPanel>
  );
}
