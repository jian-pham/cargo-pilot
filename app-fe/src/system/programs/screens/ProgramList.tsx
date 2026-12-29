'use client';
import { ListTreeIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Notice } from '@/common/components/feedback/Notice';
import { ListWithPanel } from '@/common/components/record/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { TableButtons } from '@/common/grid/TableButtons';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { programKey } from '@/common/menu/program-tree';
import { idOf, PROGRAM_CODE } from '@/common/menu/tree';
import type { MenuNode } from '@/common/menu/types';
import { withOpen } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../../shell/navigation';
import { Page } from '../../shell/Page';
import { useListSearch } from '../../shell/useListSearch';
import { useProgramColumns } from '../columns';
import { ProgramPanel } from '../components/ProgramPanel';
import type { EditedRow } from '../new-program';
import { useProgramTree } from '../useProgramTree';

const NONE: MenuNode[] = [];

/** Every program there is, below its area and group. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const nav = useNavigate();
  const panel = useSystemPanel('programs', PROGRAM_CODE);
  const tree = useProgramTree(panel, q);
  const { table, rows, chosen, waits, flip } = tree;
  const columns = useProgramColumns(tree, panel);
  const inMenu = (node: MenuNode) => ({ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(`menu${withOpen('', idOf(node))}`) });
  const record = useRecordActions<EditedRow>(panel, { id: ({ node }) => node.code, more: ({ node }) => [inMenu(node)] });
  const actions: RowActions<EditedRow> = {
    ...record, flip: ({ node, program }) => (program ? undefined : () => flip(node)), of: (row) => (row.program ? record.of(row) : [inMenu(row.node)]),
  };
  return (
    <ListWithPanel wide panel={panel} record={<ProgramPanel panel={panel} nodes={tree.nodes ?? NONE} waits={waits(panel.id)} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <TableButtons table={table} rows={rows}
            add={{ run: tree.add, disabled: !rows, hint: chosen?.program?.reserved && !waits(chosen.node.code) ? t('newWith', { code: chosen.program.code }) : undefined }} />
        </SearchForm>
        {tree.hasNew && <Notice tone="info">{t('newText')}</Notice>}
        <CargoListGrid columns={columns} query={tree.query} rowKey={programKey} actions={actions} table={table} fillHandle={false}
          toRow={panel.id || tree.landed} empty={t('noMatch', { q })} />
      </Page>
    </ListWithPanel>
  );
}
