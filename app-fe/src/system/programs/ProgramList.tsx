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
import { useLanguages } from '@/common/languages/hooks';
import { nameIn, namesEdit, namesLine, readNames } from '@/common/menu/names';
import { holding, programKey, type ProgramRow, programRows } from '@/common/menu/program-tree';
import { idOf } from '@/common/menu/tree';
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
import { useDeleteProgram, usePrograms, useSaveProgram } from './hooks';
import { proposalFor } from './new-program';
import { OffQuestion } from './OffQuestion';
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
  const save = useSaveProgram();
  const remove = useDeleteProgram();
  /** Its refusal belongs to the open row, which shows it. */
  const saveRow = useSaveProgram();
  /** The program that shall be turned off, while the question about it is open. It stays for the text while that closes. */
  const [toTurnOff, setToTurnOff] = useState<{ program: Program; asked: boolean } | null>(null);
  const turn = ({ code, version }: Program, active: boolean) => { remove.reset(); save.mutate({ code, version, active }); };
  const panel = useSystemPanel('programs', OPENED);
  /** What the next new one starts with, and the added one whose form was asked for here. */
  const [proposal, propose] = useState<NewProgram>(() => proposalFor(undefined));
  const [asked, ask] = useState<string | null>(null);
  const all = query.data?.data;
  // Without the menu the programs are still there, only not as a tree.
  const nodes = menu.data?.data ?? (menu.isError ? NONE : undefined);
  const levels = useLevels(nodes, nodes?.find(({ kind, code }) => kind === 'PROGRAM' && code === panel.id));
  const { open } = levels;
  const rows = useMemo(() => all && nodes && { data: programRows(all, holding(nodes, all), open, q), meta: null }, [all, nodes, open, q]);
  const editing = useRowEditing<Row>({
    scope: JSON.stringify([q, levels.key]), panel, canEdit: ({ program }) => program !== undefined && !program.reserved,
    form: ({ program }) => (program?.own ? () => { ask(program.code); panel.open(program.code, { view: 'details' }); } : undefined),
    save: async ({ program }, typed) => {
      const { code, version } = program!;
      await saveRow.mutateAsync({ code, version, name: typed.name, names: readNames(typed.names!)! });
    },
  });
  const put = (row: Row, fields: Partial<MenuNode>): Row => ({ ...row, node: { ...row.node, ...fields } });
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('name'), minWidth: 210, cell: (row) => <TreeName row={row} muted={row.program?.reserved} onFlip={levels.flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, put: (row, name) => put(row, { name }) },
    },
    { key: 'names', header: common('otherNames'), width: 230, cell: ({ program }) => program && namesLine(program.names), edit: namesEdit(languages, common('language'), ({ program }) => program?.names ?? {}, (row, names) => ({ ...row, program: row.program && { ...row.program, names } })) },
    { key: 'code', header: system('code'), width: 160, cell: ({ node, program }) => <span className={program?.reserved ? `
      text-muted-foreground
    ` : undefined}>{node.code}</span> },
    { key: 'controls', header: t('controls'), width: 140, wrap: true, cell: ({ program }) => program?.controls.map((control) => nameIn(control, locale)).join(', ') },
    { key: 'packages', header: t('packages'), width: 90, cell: ({ program }) => program && !program.reserved && (program.sold ? program.packages : t('everyCompany')) },
    { key: 'state', header: system('state'), width: 100, cell: ({ program }) => program && (program.reserved ? <StateLabel program={program} /> : (
      <Switch size="sm" checked={program.active} disabled={program.fixed || save.isPending || editing.active} aria-label={t('turn', { name: nameIn(program, locale) })} data-testid={`on-${program.code}`}
        onCheckedChange={(on) => { if (on) turn(program, true); else setToTurnOff({ program, asked: true }); }} />
    )) },
  ];
  const inMenu = (code: string) => `menu${withOpen('', idOf({ kind: 'PROGRAM', code }))}`;
  const record = useRecordActions<Row>(panel, { id: ({ node }) => node.code,
    more: ({ node: { code } }) => [{ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(inMenu(code)) }],
  });
  const actions: RowActions<Row> = { ...record, open: undefined, of: (row) => (row.program ? record.of(row) : []) };
  /** The row of the open record, unless the search leaves it out. */
  const opened = rows?.data.find(({ program }) => program?.code === panel.id);
  const chosen = rows?.data.find((row) => programKey(row) === editing.chosen);
  const add = () => { propose(proposalFor(chosen)); panel.open('new'); };
  const failure = save.error ?? remove.error;
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} nodes={nodes ?? NONE} proposal={proposal} asked={asked} onAsked={() => ask(null)} onEdit={opened && (() => editing.open(programKey(opened)))} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <EditButtons editing={editing} rows={rows?.data} rowKey={programKey}
            add={{ run: add, disabled: !all, hint: chosen?.program?.reserved ? t('newWith', { code: chosen.program.code }) : undefined }}
            remove={({ program }) => (program?.own && !remove.isPending ? {
              title: t('deleteTitle', { name: nameIn(program, locale) }), text: t('deleteText'),
              run: () => { save.reset(); remove.mutate(program.code, { onSuccess: () => { if (panel.id === program.code) panel.close(); } }); },
            } : undefined)} />
        </SearchForm>
        {failure && <Notice tone="error">{errorText.message(failure)}</Notice>}
        <CargoListGrid columns={columns} query={{ ...query, data: rows, refetch: () => Promise.all([query.refetch(), menu.refetch()]) }} rowKey={programKey} actions={actions} editing={editing}
          toRow={panel.id || undefined} empty={t('noMatch', { q })} />
      </Page>
      {toTurnOff && <OffQuestion program={toTurnOff.program} open={toTurnOff.asked} onAnswer={(yes) => { if (yes) turn(toTurnOff.program, false); setToTurnOff({ ...toTurnOff, asked: false }); }} />}
    </ListWithPanel>
  );
}
