'use client';
import { useTranslations } from 'next-intl';
import { showMoment } from '@/common/api/moment';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { SearchForm } from '@/common/form/SearchForm';
import { AppLink } from '@/common/navigation/links';
import { Page } from '../../shell/Page';
import { useListSearch } from '../../shell/useListSearch';
import { Changes } from '../components/Changes';
import { useLog } from '../hooks';
import type { LogLine } from '../types';

export function LogList() {
  const t = useTranslations('log');
  const system = useTranslations('system');
  const [{ tenant, page, size }, change] = useListSearch('tenant');
  const columns: ListColumn<LogLine>[] = [
    { key: 'at', header: t('at'), width: 260, cell: (line) => showMoment(line.at) },
    { key: 'by', header: t('by'), width: 110, cell: (line) => line.by },
    { key: 'action', header: t('action'), width: 190, cell: (line) => (t.has(`actions.${line.action}`) ? t(`actions.${line.action}`) : line.action) },
    {
      key: 'tenant', header: t('tenant'), width: 130,
      cell: (line) => line.tenantCode && <AppLink href={`tenants?open=${encodeURIComponent(line.tenantCode)}`} className="
        text-primary
        hover:underline
      ">{line.tenantCode}</AppLink>,
    },
    { key: 'changes', header: t('changes'), cell: (line) => <Changes line={line} />, wrap: true },
  ];
  return (
    <Page title={system('log')}>
      <SearchForm q={tenant} label={t('tenantCode')} onSearch={(code) => change({ tenant: code })} />
      <CargoListGrid columns={columns} query={useLog({ tenant: tenant || undefined, page, size })} rowKey={(line) => line.id} onPage={change}
        empty={tenant ? t('noMatch', { tenant }) : t('empty')} />
    </Page>
  );
}
