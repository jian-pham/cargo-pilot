'use client';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { OneTimeLink } from '@/common/components/account/OneTimeLink';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../../shell/navigation';
import { Page } from '../../shell/Page';
import { useListSearch } from '../../shell/useListSearch';
import { useAdministratorColumns } from '../columns';
import { AdministratorPanel, type LinkFor } from '../components/AdministratorPanel';
import { useAdministrators, useSaveAdministrators } from '../hooks';
import type { Administrator, NewAdministrator } from '../types';

/** A new one has no record yet, so its number is below zero. */
const blank = (n: number): Administrator => ({ id: -n, loginId: '', displayName: '', active: true, version: 0 });
const rowKey = (a: Administrator) => (a.id > 0 ? a.loginId : `new${a.id}`);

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
  // Of those that were just added. Each stays until it is closed, because nobody can see it again.
  const [made, setMade] = useState<NewAdministrator[]>([]);
  const { mutateAsync: save } = useSaveAdministrators();
  const table = useTableEditing<Administrator>({ rowKey, blank, name: (a) => a.loginId, submit: async (changes) => {
    const { data } = await save(changes);
    setMade((before) => [...data.added, ...before]);
  } });
  const query = useAdministrators(search);
  const columns = useAdministratorColumns();
  const actions = useRecordActions<Administrator>(panel, { id: (a) => a.id });
  return (
    <ListWithPanel panel={panel} record={<AdministratorPanel panel={panel} link={link} onLink={setLink} />}>
      <Page title={system('administrators')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <TableButtons table={table} />
        </SearchForm>
        <p className="text-sm text-muted-foreground">{t('newText')} {t('editText')}</p>
        {made.map((one) => (
          <OneTimeLink key={one.administrator.id} made={one} name={`${one.administrator.displayName} (${one.administrator.loginId})`}
            onClose={() => setMade((before) => before.filter((other) => other !== one))} />
        ))}
        <CargoListGrid columns={columns} query={query} rowKey={rowKey} actions={actions} table={table} onPage={change}
          empty={t('noMatch', { q: search.q })} />
      </Page>
    </ListWithPanel>
  );
}
