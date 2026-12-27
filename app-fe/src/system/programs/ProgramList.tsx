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
import { Notice } from '@/common/components/Notice';
import { ListWithPanel } from '@/common/components/RecordPanel';
import { SearchForm } from '@/common/form/SearchForm';
import { useMenuNodes } from '@/common/menu/hooks';
import { nameIn } from '@/common/menu/names';
import { holding, programKey, programRows } from '@/common/menu/program-tree';
import { idOf, keyOf, PROGRAM_CODE } from '@/common/menu/tree';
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
import { CodeCell, codeLock, LockedCell } from './CodeCell';
import { ButtonsDialog } from './ButtonsDialog';
import { blankProgram, controlsText, type EditedRow as Row, isNewProgram, readControls, withNew, wrongControls, wrongPage, wrongProgramCode, wrongUrl } from './new-program';
import { PAGE_NAMES, PageOf, UrlOf } from './PageOf';
import { ProgramPanel } from './ProgramPanel';
import type { Program } from './types';

const NONE: MenuNode[] = [];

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
  const panel = useSystemPanel('programs', PROGRAM_CODE);
  const all = query.data?.data;
  // Without the menu the programs are still there, only not as a tree.
  const nodes = menu.data?.data ?? (menu.isError ? NONE : undefined);
  const levels = useLevels(nodes, nodes?.find(({ kind, code }) => kind === 'PROGRAM' && code === panel.id));
  const { open } = levels;
  /** The program that was just added, to scroll to. Forgotten once the lines change again, which would scroll back to it. */
  const [landed, land] = useState<string>();
  /** The row whose buttons are open in a window. It stays for the text while the window closes. */
  const [buttons, setButtons] = useState<{ row: Row; open: boolean } | null>(null);
  const flip = (node: MenuNode) => { land(undefined); levels.flip(node); };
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
    rowKey: programKey, name: ({ node, program }) => program?.newCode ?? node.code, question, canDelete: ({ program }) => program?.own === true, deleteText: t('deleteText'),
    submit: async ({ added, changed, before, deleted }) => {
      await save.mutateAsync({ added: added.map(({ program }) => ({ code: program!.newCode!, name: program!.name, page: program!.page ?? '', url: program!.url ?? '', controls: program!.controls })), deleted: deleted.map(({ program }) => ({ code: program!.code, version: program!.version })), changed: changed.map(({ program }, i) => {
      const [now, was] = [program!, before[i]!.program!];
      // Only what was changed.
      return { code: now.code, version: now.version, ...(now.name !== was.name && { name: now.name }), ...(now.newCode !== undefined && now.newCode !== now.code && { newCode: now.newCode }), ...(now.active !== was.active && { active: now.active }),
        ...(now.page !== was.page && { page: now.page ?? '' }), ...(now.url !== was.url && { url: now.url ?? '' }), ...(controlsText(now.controls) !== controlsText(was.controls) && { controls: now.controls }) };
      }) });
      // Nothing has the old code any more.
      if ([...deleted, ...changed.filter(({ program }) => program!.newCode !== undefined && program!.newCode !== program!.code)].some(({ program }) => program!.code === panel.id)) panel.close();
      land(added.at(-1)?.program!.newCode);
      // Each went to the end of the group that its code names, and is not lost from sight.
      for (const { program } of added) {
        const group = nodes?.find(({ kind, code }) => kind === 'GROUP' && code === program!.newCode!.slice(0, 7));
        if (group) { levels.lead(group); levels.add([keyOf(group)]); }
      }
    },
  });
  // The place is that of the menu, and the name that of the program: the menu may call it otherwise.
  const shown = useMemo(() => {
    if (!all || !nodes) return undefined;
    const names = new Map(all.map(({ code, name }) => [code, name]));
    return holding(nodes, all).map((node) => (node.kind === 'PROGRAM' ? { ...node, name: names.get(node.code) ?? node.name, names: {}, icon: null } : node));
  }, [all, nodes]);
  const draw = useCallback((kept: ReadonlySet<string>, added: Row[]) => (
    all && shown ? withNew(programRows(all, shown, open, q, new Set([...kept, ...added.flatMap(({ after }) => after ?? [])])), added) : []
  ), [all, shown, open, q]);
  const tree = useTreeRows({ table, draw });
  const rows = shown && { data: tree.rows, meta: null };
  const put = (row: Row, fields: Partial<Program>): Row => ({ ...row, node: { ...row.node, ...(fields.name !== undefined && { name: fields.name }) }, program: { ...row.program!, ...fields } });
  /** An area or group is only a heading, which the standard menu names. A reserved one is a program from the first change on. */
  const isProgram = ({ program }: Row) => program !== undefined;
  /** Its line has changes. What such a program has now may be free after the save, which the backend checks. */
  const waits = (code: string) => table.waiting.some(({ key }) => key === code);
  const othersOf = (code: string) => (all ?? []).filter((program) => program.code !== code);
  const columns: ListColumn<Row>[] = [
    {
      key: 'name', header: common('mainName'), minWidth: 210, onNew: true, cell: (row) => <TreeName row={row} now={tree.now(row)} muted={row.program?.reserved} onFlip={flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, when: isProgram, put: (row, name) => put(row, { name }) },
    },
    {
      key: 'code', header: system('code'), width: 150, onNew: true, cell: ({ node, program }) => (program ? <CodeCell code={program.newCode ?? node.code} program={program} /> : node.code),
      edit: {
        value: ({ program }) => program?.newCode ?? program?.code ?? '', required: true, most: 15, upperCase: true, when: ({ program }) => program !== undefined && !codeLock(program),
        check: (code, { program }) => (code === program?.code ? undefined : wrongProgramCode(code, all ?? [], nodes ?? NONE) ?? (waits(code) ? 'codeUsed' : undefined)), put: (row, newCode) => ({ ...row, program: { ...row.program!, newCode } }),
      },
    },
    {
      key: 'url', header: t('url'), width: 110, onNew: true, cell: ({ program }) => program && <UrlOf url={program.url} />,
      edit: { value: ({ program }) => program?.url ?? '', most: 100, when: isProgram, check: (url, { program }) => wrongUrl(url, othersOf(program!.code).filter(({ code }) => !waits(code))), put: (row, url) => put(row, { url: url || null }) },
    },
    {
      key: 'page', header: t('page'), width: 235, onNew: true, cell: ({ program }) => program && <PageOf page={program.page} />,
      edit: { value: ({ program }) => program?.page ?? '', suggestions: PAGE_NAMES, most: 200, when: isProgram, check: wrongPage, put: (row, page) => put(row, { page: page || null }) },
    },
    {
      key: 'controls', header: t('controls'), width: 130, wrap: true, onNew: true,
      cell: ({ program }) => program && (
        <LockedCell why={program.own || program.reserved ? undefined : t('lockedControls')}>
          {program.controls.map((control) => nameIn(control, locale)).join(', ') || <span className="text-muted-foreground">{t('noButtons')}</span>}
        </LockedCell>
      ),
      edit: {
        value: ({ program }) => controlsText(program?.controls ?? []), open: (row) => setButtons({ row, open: true }), when: ({ program }) => program?.own === true || program?.reserved === true,
        check: (text, { program }) => wrongControls(text, othersOf(program!.code)), put: (row, text) => put(row, { controls: readControls(text) ?? [] }),
      },
    },
    { key: 'state', header: system('state'), width: 90, cell: ({ program }) => program && (
      <CellSwitch checked={program.active} disabled={program.fixed || table.sending} aria-label={t('turn', { name: program.name })} data-testid={`on-${program.code}`} />
    ), edit: { toggle: true, field: 'active', value: ({ program }) => String(program?.active ?? false), when: (row) => isProgram(row) && !row.program!.fixed && !isNewProgram(row), put: (row, active) => put(row, { active: active === 'true' }) } },
  ];
  const inMenu = (node: MenuNode) => ({ key: 'menu', label: t('inMenu'), icon: ListTreeIcon, run: () => nav.push(`menu${withOpen('', idOf(node))}`) });
  const record = useRecordActions<Row>(panel, { id: ({ node }) => node.code,
    more: ({ node }) => [inMenu(node)],
  });
  const actions: RowActions<Row> = { ...record, flip: ({ node, program }) => (program ? undefined : () => flip(node)), of: (row) => (row.program ? record.of(row) : [inMenu(row.node)]) };
  const chosen = rows?.data.find((row) => programKey(row) === table.chosen);
  const closeButtons = () => setButtons((now) => now && { ...now, open: false });
  const add = () => { land(undefined); table.addRow((n) => blankProgram(chosen && waits(chosen.node.code) ? { ...chosen, program: undefined } : chosen, n)); };
  return (
    <ListWithPanel panel={panel} record={<ProgramPanel panel={panel} nodes={nodes ?? NONE} />}>
      <Page title={system('programs')}>
        <SearchForm q={q} onSearch={(next) => change({ q: next })}>
          <TableButtons table={table} rows={rows?.data}
            add={{ run: add, disabled: !rows, hint: chosen?.program?.reserved && !waits(chosen.node.code) ? t('newWith', { code: chosen.program.code }) : undefined }} />
        </SearchForm>
        {tree.added.length > 0 && <Notice tone="info">{t('newText')}</Notice>}
        <CargoListGrid columns={columns} query={{ ...query, data: rows, refetch: () => Promise.all([query.refetch(), menu.refetch()]) }} rowKey={programKey} actions={actions} table={table} fillHandle={false}
          toRow={panel.id || landed} empty={t('noMatch', { q })} />
        {buttons && <ButtonsDialog open={buttons.open} program={{ ...buttons.row.program!, code: buttons.row.program!.newCode ?? buttons.row.program!.code }} others={othersOf(buttons.row.program!.code)}
          onCancel={closeButtons} onDone={(controls) => { table.write(programKey(buttons.row), 'controls', controlsText(controls)); closeButtons(); }} />}
      </Page>
    </ListWithPanel>
  );
}
