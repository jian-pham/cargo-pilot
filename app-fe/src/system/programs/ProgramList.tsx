'use client';
import { ListTreeIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { CellSwitch } from '@/common/grid/CellSwitch';
import { TableButtons } from '@/common/grid/TableButtons';
import { type TableChanges, useTableEditing } from '@/common/grid/tableEditing';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { RowActions } from '@/common/grid/rowActions';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { idOf } from '@/common/menu/tree';
import { TreeName } from '@/common/menu/TreeName';
import type { MenuNode } from '@/common/menu/types';
import { useLevels } from '@/common/menu/useLevels';
import { useTreeRows } from '@/common/menu/useTreeRows';
import { withOpen } from '@/common/navigation/address';
import { systemApi } from '../session/client';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { usePrograms, useSavePrograms } from './hooks';
import { proposalFor, wrongProgramCode } from './new-program';
import { PageOf } from './PageOf';
import { ProgramPanel } from './ProgramPanel';
import type { NewProgram, Program } from './types';

const NONE: MenuNode[] = [];
const OPENED = /^(?:new|[A-Z][A-Z0-9_]*)$/;
/** With the code that is typed, until it is saved. */
type Row = ProgramRow<Program & { newCode?: string }>;

/** Every program there is, below its area and group. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const common = useTranslations('common');
  const locale = useLocale();
  const nav = useNavigate();
  const query = usePrograms();
  const menu = useMenuNodes(systemApi);
  const save = useSavePrograms();
  const panel = useSystemPanel('programs', OPENED);
  /** What the next new one starts with. */
  const [proposal, propose] = useState<NewProgram>(() => proposalFor(undefined));
  const all = query.data?.data;
  // Without the menu the programs are still there, only not as a tree.
  const nodes = menu.data?.data ?? (menu.isError ? NONE : undefined);
  const levels = useLevels(nodes, nodes?.find(({ kind, code }) => kind === 'PROGRAM' && code === panel.id));
  const { open } = levels;
  /** Turning one off counts for every company at once, so the question before saving says it. */
  const question = ({ changed, before }: TableChanges<Row>) => {
    const off = changed.flatMap(({ program }, i) => (!program!.active && before[i]!.program!.active ? [program!] : []));
    if (!off[0]) return undefined;
    const names = off.map(({ name }) => name).join(', ');
    return {
      title: off.length > 1 ? t('offManyTitle', { count: off.length }) : t('offTitle', { name: names }),
      text: off.length > 1 ? t('offManyText', { names }) : off[0].sold ? t('offText', { count: off[0].packages }) : t('offEveryText'), action: t('turnOff'), danger: true,
    };
  };
  const table = useTableEditing<Row>({
    rowKey: programKey, name: ({ node }) => node.code, question, canDelete: ({ program }) => program?.own === true, deleteText: t('deleteText'),
    submit: async ({ changed, before, deleted }) => {
      await save.mutateAsync({ deleted: deleted.map(({ program }) => ({ code: program!.code, version: program!.version })), changed: changed.map(({ program }, i) => {
      const [now, was] = [program!, before[i]!.program!];
      // Only what was changed.
      return { code: now.code, version: now.version, ...(now.name !== was.name && { name: now.name }), ...(now.newCode !== undefined && now.newCode !== now.code && { newCode: now.newCode }), ...(now.active !== was.active && { active: now.active }) };
      }) });
      // Nothing has the old code any more.
      if ([...deleted, ...changed.filter(({ program }) => program!.newCode !== undefined && program!.newCode !== program!.code)].some(({ program }) => program!.code === panel.id)) panel.close();
    },
  });
  // The place is that of the menu, and the name that of the program: the menu may call it otherwise.
  const shown = useMemo(() => {
    if (!all || !nodes) return undefined;
    const names = new Map(all.map(({ code, name }) => [code, name]));
    return holding(nodes, all).map((node) => (node.kind === 'PROGRAM' ? { ...node, name: names.get(node.code) ?? node.name, names: {}, icon: null } : node));
  }, [all, nodes]);
  const draw = useCallback((kept: ReadonlySet<string>) => (all && shown ? programRows(all, shown, open, q, kept) : []), [all, shown, open, q]);
  const tree = useTreeRows({ table, draw });
  const rows = shown && { data: tree.rows, meta: null };
  const put = (row: Row, fields: Partial<Program>): Row => ({ ...row, node: { ...row.node, ...(fields.name !== undefined && { name: fields.name }) }, program: { ...row.program!, ...fields } });
  /** An area or group is only a heading, and a reserved one is only read. */
  const built = ({ program }: Row) => program !== undefined && !program.reserved;
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('mainName'), minWidth: 210, cell: (row) => <TreeName row={row} now={tree.now(row)} muted={row.program?.reserved} onFlip={levels.flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, when: built, put: (row, name) => put(row, { name }) },
    },
    {
      key: 'code', header: system('code'), width: 160, cell: ({ node, program }) => <span className={program?.reserved ? `
        text-muted-foreground
      ` : undefined}>{program?.newCode ?? node.code}</span>,
      // Packages, rights and bookmarks hold the code of any other.
      edit: {
        value: ({ program }) => program?.newCode ?? program?.code ?? '', field: 'newCode', required: true, most: 15, upperCase: true, when: ({ program }) => program?.own === true && program.packages === 0,
        check: (code, { program }) => (code === program?.code ? undefined : wrongProgramCode(code, all ?? [], nodes ?? NONE)), put: (row, newCode) => ({ ...row, program: { ...row.program!, newCode } }),
      },
    },
    { key: 'page', header: t('page'), width: 220, cell: ({ program }) => program && <PageOf code={program.code} /> },
    { key: 'controls', header: t('controls'), width: 140, wrap: true, cell: ({ program }) => program?.controls.map((control) => nameIn(control, locale)).join(', ') },
    { key: 'state', header: system('state'), width: 100, cell: ({ program }) => program && !program.reserved && (
      <CellSwitch checked={program.active} disabled={program.fixed || table.sending} aria-label={t('turn', { name: program.name })} data-testid={`on-${program.code}`} />
    ), edit: { toggle: true, field: 'active', value: ({ program }) => String(program?.active ?? false), when: (row) => built(row) && !row.program!.fixed, put: (row, active) => put(row, { active: active === 'true' }) } },
  ];
  const inMenu = (code: string) => `menu${withOpen('', idOf({ kind: 'PROGRAM', code }))}`;
  const record = useRecordActions<Row>(panel, { id: ({ node }) => node.code,
    more: ({ node: { code } }) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(inMenu(code)) }],
  });
  const actions: RowActions<Row> = { ...record, flip: ({ node, program }) => (program ? undefined : () => levels.flip(node)), of: (row) => (row.program ? record.of(row) : []) };
  const chosen = rows?.data.find((row) => programKey(row) === table.chosen);
  const add = () => { propose(proposalFor(chosen)); panel.open('new'); };
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} nodes={nodes ?? NONE} proposal={proposal} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <TableButtons table={table} rows={rows?.data}
            add={{ run: add, disabled: !all, hint: chosen?.program?.reserved ? t('newWith', { code: chosen.program.code }) : undefined }} />
        </SearchForm>
        <CargoListGrid columns={columns} query={{ ...query, data: rows, refetch: () => Promise.all([query.refetch(), menu.refetch()]) }} rowKey={programKey} actions={actions} table={table} fillHandle={false}
          toRow={panel.id || undefined} empty={t('noMatch', { q })} />
      </Page>
    </ListWithPanel>
  );
}
