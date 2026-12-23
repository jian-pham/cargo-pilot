'use client';
import { PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { Pager } from '@/common/components/Pager';
import { StatusLabel } from '@/common/components/StatusLabel';
import { SearchForm } from '@/common/form/SearchForm';
import { formatListSearch, type ListSearch, parseListSearch, tabName } from '@/common/navigation/address';
import { AppLink, useNavigate } from '@/common/navigation/links';
import { freeNewRecord } from '@/common/navigation/tabs';
import { Button } from '@/common/ui/button';
import { Card } from '@/common/ui/card';
import { Empty, EmptyDescription } from '@/common/ui/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/common/ui/table';
import { usePartnerList } from './hooks';

const COLUMNS = ['code', 'name', 'taxId', 'email', 'status'] as const;

export function PartnerList({ search: address, canWrite }: { search: string; canWrite: boolean }) {
  const t = useTranslations();
  const nav = useNavigate();
  const errorText = useErrorText();
  const search = parseListSearch(address);
  const setSearch = (next: ListSearch) => nav.push(tabName('PARTNER') + formatListSearch(next));
  const { data, error, refetch, isPlaceholderData } = usePartnerList(search);

  return (
    <div className="grid gap-4">
      <SearchForm q={search.q} onSearch={(q) => setSearch({ q, page: 0 })}>
        {canWrite && <Button data-testid="action-new" onClick={() => nav.push(freeNewRecord('PARTNER'))}><PlusIcon aria-hidden />{t('common.new')}</Button>}
      </SearchForm>
      {error && (
        <Notice tone="error" action={<Button variant="outline" size="xs" onClick={() => refetch()}>{t('common.retry')}</Button>}>{errorText.message(error)}</Notice>
      )}
      {(data || !error) && (
        <Card className="gap-0 py-0">
          <Table aria-busy={!data || isPlaceholderData} className={isPlaceholderData ? 'opacity-60' : undefined}>
            <TableHeader className="bg-sunken">
              <TableRow>
                {COLUMNS.map((c) => <TableHead key={c} scope="col" className="h-8 px-3 text-xs text-muted-foreground">{t(`partner.${c}`)}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((p) => (
                <TableRow key={p.id} data-testid={`row-${p.id}`}>
                  <TableCell className="px-3"><AppLink href={tabName('PARTNER', p.id)} className="font-medium text-primary hover:underline">{p.code}</AppLink></TableCell>
                  <TableCell className="px-3 whitespace-normal">{p.name}</TableCell>
                  <TableCell className="px-3">{p.taxId}</TableCell>
                  <TableCell className="px-3">{p.email}</TableCell>
                  <TableCell className="px-3">
                    <StatusLabel tone={p.active ? 'success' : 'neutral'}>{t(p.active ? 'partner.active' : 'partner.inactive')}</StatusLabel>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!data && <Empty><EmptyDescription>{t('common.loading')}</EmptyDescription></Empty>}
          {data?.data.length === 0 && (
            <Empty><EmptyDescription>{search.q ? t('partner.noMatch', { q: search.q }) : t('partner.empty')}</EmptyDescription></Empty>
          )}
        </Card>
      )}
      {data?.meta && data.meta.total > 0 && <Pager meta={data.meta} onPage={(page) => setSearch({ ...search, page })} />}
    </div>
  );
}
