'use client';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { severalOf, severalText } from '@/common/grid/columnEdit';
import { cargoColumns } from '@/common/grid/columns';
import { TableButtons } from '@/common/grid/TableButtons';
import { type TableChanges, useTableEditing } from '@/common/grid/tableEditing';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useSystemPanel } from '../../shell/navigation';
import { Page } from '../../shell/Page';
import { useListSearch } from '../../shell/useListSearch';
import { useMenuNodes } from '@/common/menu/hooks';
import { systemApi } from '../../session/client';
import { useProgramNames, usePrograms } from '../../programs/hooks';
import { usePackages, useSavePackages } from '../hooks';
import { PackagePanel } from '../components/PackagePanel';
import type { Package } from '../types';

/** A new one has no record yet, so its number is below zero. Nobody has said yet how many users it allows. */
const blank = (n: number): Package => ({ id: -n, code: '', name: '', maxUsers: 0, programs: [], tenants: 0, version: 0 });
const rowKey = (p: Package) => (p.id > 0 ? p.code : `new${p.id}`);
/** The largest that the backend can read. */
const MOST_USERS = 2 ** 31 - 1;

export function PackageList() {
  const t = useTranslations('packages');
  const system = useTranslations('system');
  const panel = useSystemPanel('packages');
  const [search, change] = useListSearch();
  const sellable = usePrograms().data?.data;
  // The names are those of the menu. If they came later, they would close the cell that is open.
  const programs = useMenuNodes(systemApi).isPending ? undefined : sellable;
  const nameOf = useProgramNames();
  const options = useMemo(() => (programs ?? []).filter(({ sold }) => sold).map(({ code }) => ({ value: code, label: nameOf(code) })), [programs, nameOf]);
  const namesOf = (codes: string[]) => codes.map(nameOf).join(', ');
  /** A change reaches every company that has the package, and what it loses is said first. */
  const question = ({ changed, before }: TableChanges<Package>) => {
    const count = before.reduce((sum, { tenants }) => sum + tenants, 0);
    if (!count) return undefined;
    const taken = before.flatMap(({ code, tenants, programs: had }, i) => {
      const gone = tenants ? had.filter((one) => !changed[i]!.programs.includes(one)) : [];
      return gone.length ? [{ code, tenants, gone: namesOf(gone) }] : [];
    });
    if (!taken[0]) return { text: t('reach', { count }) };
    const lost = taken.length > 1 ? taken.map(({ code, gone }) => t('takeOf', { code, programs: gone })).join('; ') : taken[0].gone;
    return { title: t('takeTitle'), text: t('takeText', { programs: lost, count: taken.reduce((sum, { tenants }) => sum + tenants, 0) }), action: t('take'), danger: true };
  };
  const { mutateAsync: submit } = useSavePackages();
  const table = useTableEditing<Package>({ rowKey, blank, submit, question, name: (p) => p.code });
  const make = cargoColumns<Package>(t);
  const columns: ListColumn<Package>[] = [
    make.record('code', { header: system('code'), edit: { required: true, most: 30, upperCase: true, when: (_, isNew) => isNew } }),
    make.text('name', { header: system('displayName'), edit: { required: true, most: 100 } }),
    {
      key: 'maxUsers', header: t('maxUsers'), cell: (p) => p.maxUsers || null,
      edit: {
        number: true, required: true, value: (p) => (p.maxUsers ? String(p.maxUsers) : ''), put: (p, value) => ({ ...p, maxUsers: Number(value) }),
        check: (value) => (Number(value) <= 0 ? 'Positive' : Number.isInteger(Number(value)) && Number(value) <= MOST_USERS ? undefined : 'invalid'),
      },
    },
    {
      key: 'programs', header: t('programs'), wrap: true, minWidth: 260, cell: (p) => namesOf(p.programs),
      edit: { several: true, options: () => options, when: () => programs !== undefined, value: (p) => severalText(p.programs), put: (p, value) => ({ ...p, programs: severalOf(value) }) },
    },
    make.text('tenants'),
  ];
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
