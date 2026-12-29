'use client';
import { useTranslations } from 'next-intl';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { useProgramNames } from '../../programs/hooks';
import { useSystemPanel } from '../../shell/navigation';
import { Page } from '../../shell/Page';
import { useListSearch } from '../../shell/useListSearch';
import { usePackageColumns } from '../columns';
import { PackagePanel } from '../components/PackagePanel';
import { usePackages, useSavePackages } from '../hooks';
import { takingQuestion } from '../taking-question';
import type { Package } from '../types';

/** A new one has no record yet, so its number is below zero. Nobody has said yet how many users it allows. */
const blank = (n: number): Package => ({ id: -n, code: '', name: '', maxUsers: 0, programs: [], tenants: 0, version: 0 });
const rowKey = (p: Package) => (p.id > 0 ? p.code : `new${p.id}`);

export function PackageList() {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const panel = useSystemPanel('packages');
  const [search, change] = useListSearch();
  const nameOf = useProgramNames();
  const { mutateAsync: submit } = useSavePackages();
  const table = useTableEditing<Package>({
    rowKey, blank, submit, name: (p) => p.code, question: (changes) => takingQuestion(changes, (codes) => codes.map(nameOf).join(', '), t),
  });
  const columns = usePackageColumns(nameOf);
  const actions = useRecordActions<Package>(panel, { id: (p) => p.id });
  return (
    <ListWithPanel panel={panel} record={<PackagePanel panel={panel} />}>
      <Page title={system('packages')}>
        <SearchForm q={search.q} onSearch={(q) => change({ q })}>
          <TableButtons table={table} />
        </SearchForm>
        <CargoListGrid columns={columns} query={usePackages(search)} rowKey={rowKey} actions={actions} table={table} onPage={change}
          empty={search.q ? t('noMatch', { q: search.q }) : t('empty')} />
      </Page>
    </ListWithPanel>
  );
}
