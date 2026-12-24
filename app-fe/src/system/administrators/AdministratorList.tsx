'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Notice } from '@/common/components/Notice';
import { EditButtons } from '@/common/grid/EditButtons';
import { useRowEditing } from '@/common/grid/rowEditing';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { ActiveLabel } from './ActiveLabel';
import { AdministratorPanel, type LinkFor } from './AdministratorPanel';
import { useAdministrators, useSaveAdministrator } from './hooks';
import type { Administrator } from './types';

const BLANK: Administrator = { id: 0, loginId: '', displayName: '', active: true, version: 0 };

export function AdministratorList() {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const panel = useSystemPanel('administrators');
  const [search, change] = useListSearch();
  const [link, setLink] = useState<LinkFor | null>(null);
  // It is shown once: gone when another record is opened, or none.
  const shows = link !== null && panel.id === String(link.id);
  if (shows && !link.seen) setLink({ ...link, seen: true });
  if (link?.seen && !shows) setLink(null);
  const { mutateAsync: save } = useSaveAdministrator();
  const editing = useRowEditing<Administrator>({
    scope: JSON.stringify(search),
    save: async (administrator, typed, isNew) => {
      const { loginId = administrator.loginId, displayName, state } = typed;
      const { administrator: { id }, made } = await save({ administrator: isNew ? null : administrator, loginId, displayName: displayName!, active: state !== 'false' });
      // The link is shown only now, so the panel opens with it.
      if (made) { setLink({ id, made, name: displayName! }); panel.open(id, { view: 'details' }); }
      return loginId;
    },
  });
  const query = useAdministrators(search);
  const columns: ListColumn<Administrator>[] = [
    { key: 'loginId', header: t('loginId'), cell: (a) => <span className="font-medium">{a.loginId}</span>,
      edit: { value: (a) => a.loginId, required: true, most: 100, when: (_, isNew) => isNew, put: (a, loginId) => ({ ...a, loginId }) } },
    { key: 'displayName', header: system('displayName'), cell: (a) => a.displayName, edit: { value: (a) => a.displayName, required: true, most: 200 } },
    { key: 'state', header: system('state'), cell: (a) => <ActiveLabel active={a.active} />,
      edit: {
        value: (a) => String(a.active), required: true, field: 'active', when: (_, isNew) => !isNew, put: (a, active) => ({ ...a, active: active === 'true' }),
        options: () => [{ value: 'true', label: system('ACTIVE') }, { value: 'false', label: t('inactive') }],
      } },
  ];
  const actions = useRecordActions<Administrator>(panel, { id: (a) => a.id, name: (a) => a.loginId, canEdit: () => true, editRow: (a, column) => editing.open(a.loginId, column) });
  return (
    <ListWithPanel panel={panel} record={<AdministratorPanel panel={panel} link={link} onLink={setLink} />}>
      <Page title={system('administrators')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <EditButtons editing={editing} rows={query.data?.data} rowKey={(a) => a.loginId} actions={actions} add={{ run: () => { if (panel.id) panel.close(); editing.add(BLANK); } }} />
        </SearchForm>
        {editing.active && <Notice tone="info">{t(editing.isNew ? 'newText' : 'editText')}</Notice>}
        <CargoListGrid columns={columns} query={query} rowKey={(a) => a.loginId} actions={actions} editing={editing} onPage={(page) => change({ page })}
          empty={t('noMatch', { q: search.q })} />
      </Page>
    </ListWithPanel>
  );
}
