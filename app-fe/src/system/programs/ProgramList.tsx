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
import { useLanguages } from '@/common/languages/hooks';
import { nameIn, namesEdit, namesLine, namesText } from '@/common/menu/names';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { idOf } from '@/common/menu/tree';
import { TreeName } from '@/common/menu/TreeName';
import type { MenuNode } from '@/common/menu/types';
import { useLevels } from '@/common/menu/useLevels';
import { useTreeRows } from '@/common/menu/useTreeRows';
import { withOpen } from '@/common/navigation/address';
import { useErrorText } from '@/common/api/errors';
import { Notice } from '@/common/components/Notice';
import { systemApi } from '../session/client';
import { useNavigate } from '@/common/navigation/links';
import { useSystemPanel } from '../shell/navigation';
import { Page } from '../shell/Page';
import { useListSearch } from '../shell/useListSearch';
import { useDeleteProgram, usePrograms, useSavePrograms } from './hooks';
import { proposalFor } from './new-program';
import { ProgramPanel } from './ProgramPanel';
import { StateLabel } from './StateLabel';
import type { NewProgram, Program } from './types';

const NONE: MenuNode[] = [];
const OPENED = /^(?:new|[A-Z][A-Z0-9_]*)$/;
type Row = ProgramRow<Program>;

/** Every program there is, below its area and group. The list comes whole, so it is searched here. */
export function ProgramList() {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const [{ q }, change] = useListSearch();
  const common = useTranslations('common');
  const locale = useLocale();
  const languages = useLanguages();
  const errorText = useErrorText();
  const nav = useNavigate();
  const query = usePrograms();
  const menu = useMenuNodes(systemApi);
  const save = useSavePrograms();
  const remove = useDeleteProgram();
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
    const names = off.map((program) => nameIn(program, locale)).join(', ');
    return {
      title: off.length > 1 ? t('offManyTitle', { count: off.length }) : t('offTitle', { name: names }),
      text: off.length > 1 ? t('offManyText', { names }) : off[0].sold ? t('offText', { count: off[0].packages }) : t('offEveryText'), action: t('turnOff'), danger: true,
    };
  };
  const table = useTableEditing<Row>({
    rowKey: programKey, name: ({ node }) => node.code, question,
    submit: ({ changed, before }) => save.mutateAsync(changed.map(({ program }, i) => {
      const [now, was] = [program!, before[i]!.program!];
      // What nobody touched is left out, and goes on following the product.
      return { code: now.code, version: now.version, ...(now.name !== was.name && { name: now.name }), ...(namesText(now.names) !== namesText(was.names) && { names: now.names }), ...(now.active !== was.active && { active: now.active }) };
    })),
  });
  const shown = useMemo(() => all && nodes && holding(nodes, all), [all, nodes]);
  const draw = useCallback((kept: ReadonlySet<string>) => (all && shown ? programRows(all, shown, open, q, kept) : []), [all, shown, open, q]);
  const tree = useTreeRows({ table, draw });
  const rows = shown && { data: tree.rows, meta: null };
  const put = (row: Row, fields: Partial<Program>): Row => ({ ...row, node: { ...row.node, ...(fields.name !== undefined && { name: fields.name }) }, program: { ...row.program!, ...fields } });
  /** An area or group is only a heading, and a reserved one is only read. */
  const built = ({ program }: Row) => program !== undefined && !program.reserved;
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('name'), minWidth: 210, cell: (row) => <TreeName row={row} now={tree.now(row)} muted={row.program?.reserved} onFlip={levels.flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, when: built, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 230, cell: ({ program }) => program && namesLine(program.names), edit: { ...namesEdit<Row>(languages, common('language'), ({ program }) => program?.names ?? {}, (row, names) => put(row, { names })), when: built } },
    { key: 'code', header: system('code'), width: 160, cell: ({ node, program }) => <span className={program?.reserved ? `
      text-muted-foreground
    ` : undefined}>{node.code}</span> },
    { key: 'controls', header: t('controls'), width: 140, wrap: true, cell: ({ program }) => program?.controls.map((control) => nameIn(control, locale)).join(', ') },
    { key: 'packages', header: t('packages'), width: 90, cell: ({ program }) => program && !program.reserved && (program.sold ? program.packages : t('everyCompany')) },
    { key: 'state', header: system('state'), width: 100, cell: ({ program }) => program && (program.reserved ? <StateLabel program={program} /> : (
      <CellSwitch checked={program.active} disabled={program.fixed || table.sending} aria-label={t('turn', { name: nameIn(program, locale) })} data-testid={`on-${program.code}`} />
    )), edit: { toggle: true, field: 'active', value: ({ program }) => String(program?.active ?? false), when: (row) => built(row) && !row.program!.fixed, put: (row, active) => put(row, { active: active === 'true' }) } },
  ];
  const inMenu = (code: string) => `menu${withOpen('', idOf({ kind: 'PROGRAM', code }))}`;
  const record = useRecordActions<Row>(panel, { id: ({ node }) => node.code,
    more: ({ node: { code } }) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(inMenu(code)) }],
  });
  const actions: RowActions<Row> = { ...record, flip: ({ node, program }) => (program ? undefined : () => levels.flip(node)), open: (row) => { if (row.program) record.open!(row); }, of: (row) => (row.program ? record.of(row) : []) };
  const chosen = rows?.data.find((row) => programKey(row) === table.chosen);
  const add = () => { propose(proposalFor(chosen)); panel.open('new'); };
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} nodes={nodes ?? NONE} proposal={proposal} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <TableButtons table={table}
            add={{ run: add, disabled: !all, hint: chosen?.program?.reserved ? t('newWith', { code: chosen.program.code }) : undefined }}
            remove={{ rows: rows?.data, of: ({ program }) => (program?.own && !remove.isPending ? {
              title: t('deleteTitle', { name: nameIn(program, locale) }), text: t('deleteText'),
              run: () => { remove.mutate(program.code, { onSuccess: () => { if (panel.id === program.code) panel.close(); } }); },
            } : undefined) }} />
        </SearchForm>
        {remove.error && <Notice tone="error">{errorText.message(remove.error)}</Notice>}
        <CargoListGrid columns={columns} query={{ ...query, data: rows, refetch: () => Promise.all([query.refetch(), menu.refetch()]) }} rowKey={programKey} actions={actions} table={table}
          toRow={panel.id || undefined} empty={t('noMatch', { q })} />
      </Page>
    </ListWithPanel>
  );
}
