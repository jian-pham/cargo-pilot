'use client';
import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorText } from '@/common/api/errors';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { type ListColumn, ListTable } from '@/common/components/ListTable';
import { Notice } from '@/common/components/Notice';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { Button } from '@/common/ui/button';
import { type MadeLink, OneTimeLink } from '../shell/OneTimeLink';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { AddDialog, EditDialog } from './AdministratorDialog';
import { useAdministrators, useOwnLoginId, usePasswordLink } from './hooks';
import type { Administrator } from './types';

export function AdministratorList() {
  const t = useTranslations('administrators');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const [search, change] = useListSearch();
  const [open, setOpen] = useState<'new' | Administrator | null>(null);
  const [asking, setAsking] = useState<Administrator | null>(null);
  const [shown, setShown] = useState<{ made: MadeLink; name: string } | null>(null);
  const own = useOwnLoginId();
  const newLink = usePasswordLink();
  const close = () => setOpen(null);

  async function makeLink(administrator: Administrator) {
    setAsking(null);
    try {
      const { data } = await newLink.mutateAsync(administrator);
      setShown({ made: data, name: administrator.displayName });
    } catch { /* shown above the list */ }
  }

  const columns: ListColumn<Administrator>[] = [
    { key: 'loginId', header: t('loginId'), cell: (a) => <Button variant="link" className="h-auto p-0" data-testid="action-edit" onClick={() => setOpen(a)}>{a.loginId}</Button> },
    { key: 'displayName', header: system('displayName'), cell: (a) => a.displayName },
    { key: 'state', header: system('state'), cell: (a) => <StatusLabel tone={a.active ? 'success' : 'neutral'}>{a.active ? system('ACTIVE') : t('inactive')}</StatusLabel> },
    {
      key: 'link', header: t('password'),
      cell: (a) => <Button variant="outline" size="xs" data-testid="action-password-link" disabled={newLink.isPending} onClick={() => setAsking(a)}>{t('newLink')}</Button>,
    },
  ];
  return (
    <Page title={system('administrators')}>
      {shown && <OneTimeLink {...shown} onClose={() => setShown(null)} />}
      {newLink.isError && <Notice tone="error">{errorText.message(newLink.error)}</Notice>}
      <SearchForm q={search.q} onSearch={(q) => change({ q })}>
        <Button data-testid="action-new" onClick={() => setOpen('new')}><PlusIcon aria-hidden />{common('new')}</Button>
      </SearchForm>
      <ListTable columns={columns} query={useAdministrators(search)} rowKey={(a) => a.loginId} onPage={(page) => change({ page })} empty={t('noMatch', { q: search.q })} />
      {open === 'new' && <AddDialog onClose={close} onMade={({ administrator, ...made }) => setShown({ made, name: administrator.displayName })} />}
      {open && open !== 'new' && <EditDialog administrator={open} onClose={close} />}
      <ConfirmDialog open={asking !== null} title={t('linkTitle', { name: asking?.displayName ?? '' })} text={t(asking?.loginId === own ? 'ownLinkText' : 'linkText')}
        action={t('makeLink')} onCancel={() => setAsking(null)} onConfirm={() => { if (asking) void makeLink(asking); }} />
    </Page>
  );
}
