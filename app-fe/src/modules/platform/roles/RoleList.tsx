'use client';
import { CopyIcon, EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/RowMenu';
import { cargoColumns } from '@/common/grid/columns';
import { NewButton } from '@/common/components/NewButton';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { copyOf, formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/screen';
import { freeNewRecord, useTabs } from '@/common/navigation/tabs';
import { toast } from '@/common/ui/sonner';
import { useDeleteRole, useRoleList } from './hooks';
import type { Role } from './types';

export function RoleList({ search: address, can }: Pick<ScreenProps, 'search' | 'can'>) {
  const t = useTranslations('role');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const nav = useNavigate();
  const remove = useDeleteRole();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('ADM_ORG_ROL') + formatListSearch(next));
  const make = cargoColumns<Role>(t);
  const columns: ListColumn<Role>[] = [
    make.record('code'),
    make.text('name'),
    { key: 'kind', header: t('kind'), cell: (r) => <StatusLabel tone={r.system ? 'info' : 'neutral'}>{t(r.system ? 'system' : 'own')}</StatusLabel> },
  ];
  const deleteRole = ({ id }: Role) => remove.mutate(id, {
    onSuccess: () => {
      // Its tab would only say that the role does not exist.
      const { tabs, set } = useTabs.getState();
      set(tabs.filter(({ path }) => path !== tabName('ADM_ORG_ROL', id)));
    },
    onError: (error) => toast.error(errorText.message(error)),
  });
  /** A role opens in a tab of its own (ADR 0026), where it is changed as well. */
  const actions: RowActions<Role> = {
    name: (r) => r.code,
    of: (r) => {
      const target = tabName('ADM_ORG_ROL', r.id);
      const canChange = can('role:write') && !r.system;
      return [
        { key: canChange ? 'edit' : 'view', label: common(canChange ? 'edit' : 'view'), icon: canChange ? PencilIcon : EyeIcon, href: nav.href(target), run: () => nav.push(target) },
        ...(can('role:write') ? [{ key: 'copy', label: t('copy'), icon: CopyIcon, run: () => nav.push(copyOf(freeNewRecord('ADM_ORG_ROL'), r.id)) }] : []),
        ...(canChange ? [{ key: 'delete', label: t('delete'), icon: Trash2Icon, run: () => deleteRole(r), confirm: { title: t('deleteTitle', { name: r.name }), text: t('deleteText') } }] : []),
      ];
    },
  };
  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {can('role:write') && <NewButton onClick={() => nav.push(freeNewRecord('ADM_ORG_ROL'))} />}
      </SearchForm>
      <CargoListGrid actions={actions} columns={columns} query={useRoleList(search)} rowKey={(r) => r.id} onPage={(page) => setSearch({ ...search, page })} empty={t('noMatch', { q: search.q })} />
    </div>
  );
}
