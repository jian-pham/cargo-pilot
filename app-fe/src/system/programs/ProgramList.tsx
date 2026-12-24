'use client';
import { ListTreeIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { EditButtons } from '@/common/grid/EditButtons';
import { useRowEditing } from '@/common/grid/rowEditing';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useMenuNodes } from '@/common/menu/hooks';
import { useNameLanguages } from '@/common/menu/languages';
import { nameIn, namesEdit, namesLine, readNames } from '@/common/menu/names';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { idOf, PROGRAM_CODE } from '@/common/menu/tree';
import { TreeName } from '@/common/menu/TreeName';
import type { MenuNode } from '@/common/menu/types';
import { useLevels } from '@/common/menu/useLevels';
import { withOpen } from '@/common/navigation/address';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { Switch } from '@/common/ui/switch';
import { systemApi } from '../session/client';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms, useSaveProgram } from './hooks';
import { OffQuestion } from './OffQuestion';
import { ProgramPanel } from './ProgramPanel';
import type { Program } from './types';

const NONE: MenuNode[] = [];
type Row = ProgramRow<Program>;

/** Every program there is, below its area and group. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const common = useTranslations('common');
  const locale = useLocale();
  const languages = useNameLanguages();
  const errorText = useErrorText();
  const nav = useNavigate();
  const query = usePrograms();
  const menu = useMenuNodes(systemApi);
  const save = useSaveProgram();
  /** Its refusal belongs to the open row, which shows it. */
  const saveRow = useSaveProgram();
  /** The program that shall be turned off, while the question about it is open. It stays for the text while that closes. */
  const [toTurnOff, setToTurnOff] = useState<{ program: Program; asked: boolean } | null>(null);
  const turn = ({ code, version }: Program, active: boolean) => save.mutate({ code, version, active });
  const panel = useSystemPanel('programs', PROGRAM_CODE);
  const all = query.data?.data;
  // Without the menu the programs are still there, only not as a tree.
  const nodes = menu.data?.data ?? (menu.isError ? NONE : undefined);
  const levels = useLevels(nodes, nodes?.find(({ kind, code }) => kind === 'PROGRAM' && code === panel.id));
  const { open } = levels;
  const rows = useMemo(() => all && nodes && { data: programRows(all, holding(nodes, all), open, q), meta: null }, [all, nodes, open, q]);
  const editing = useRowEditing<Row>({
    scope: JSON.stringify([q, levels.key]), panel, canEdit: ({ program }) => program !== undefined,
    save: async ({ program }, typed) => {
      const { code, version } = program!;
      await saveRow.mutateAsync({ code, version, name: typed.name, names: readNames(typed.names!)! });
    },
  });
  const put = (row: Row, fields: Partial<MenuNode>): Row => ({ ...row, node: { ...row.node, ...fields } });
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('name'), minWidth: 210, cell: (row) => <TreeName row={row} onFlip={levels.flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 250, cell: ({ program }) => program && namesLine(program.names), edit: namesEdit(languages, common('language'), ({ program }) => program?.names ?? {}, (row, names) => ({ ...row, program: row.program && { ...row.program, names } })) },
    { key: 'code', header: system('code'), width: 130, cell: ({ node }) => node.code },
    { key: 'controls', header: t('controls'), width: 140, wrap: true, cell: ({ program }) => program?.controls.map(({ name }) => name).join(', ') },
    { key: 'packages', header: t('packages'), width: 90, cell: ({ program }) => program && (program.sold ? program.packages : t('everyCompany')) },
    { key: 'state', header: system('state'), width: 80, cell: ({ program }) => program && (
      <Switch size="sm" checked={program.active} disabled={program.fixed || save.isPending || editing.active} aria-label={t('turn', { name: nameIn(program, locale) })} data-testid={`on-${program.code}`}
        onCheckedChange={(on) => { if (on) turn(program, true); else setToTurnOff({ program, asked: true }); }} />
    ) },
  ];
  const inMenu = (code: string) => `menu${withOpen('', idOf({ kind: 'PROGRAM', code }))}`;
  const record = useRecordActions<Row>(panel, { id: ({ node }) => node.code,
    more: ({ node: { code } }) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(inMenu(code)) }],
  });
  const actions: RowActions<Row> = { ...record, open: undefined, of: (row) => (row.program ? record.of(row) : []) };
  /** The row of the open record, unless the search leaves it out. */
  const opened = rows?.data.find(({ program }) => program?.code === panel.id);
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} onEdit={opened && (() => editing.open(programKey(opened)))} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <EditButtons editing={editing} rows={rows?.data} rowKey={programKey} />
        </SearchForm>
        {save.isError && <Notice tone="error">{errorText.message(save.error)}</Notice>}
        <CargoListGrid columns={columns} query={{ ...query, data: rows, refetch: () => Promise.all([query.refetch(), menu.refetch()]) }} rowKey={programKey} actions={actions} editing={editing}
          toRow={panel.id || undefined} empty={t('noMatch', { q })} />
      </Page>
      {toTurnOff && <OffQuestion program={toTurnOff.program} open={toTurnOff.asked} onAnswer={(yes) => { if (yes) turn(toTurnOff.program, false); setToTurnOff({ ...toTurnOff, asked: false }); }} />}
    </ListWithPanel>
  );
}
