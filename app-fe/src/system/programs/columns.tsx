'use client';
import { useLocale, useTranslations } from 'next-intl';
import type { ListColumn } from '@/common/grid/CargoListGrid';
import { CellSwitch } from '@/common/grid/CellSwitch';
import { nameIn } from '@/common/menu/names';
import { TreeName } from '@/common/menu/TreeName';
import { shownCode } from '@/common/navigation/address';
import type { PanelState } from '@/common/navigation/useRecordPanel';
import { UrlLink } from './components/UrlLink';
import { type EditedRow, isNewProgram, wrongProgramCode, wrongUrl } from './new-program';
import type { Program } from './types';
import type { ProgramTree } from './useProgramTree';

/** An area or group is only a heading, which the standard menu names. A reserved one is a program from the first change on. */
const isProgram = ({ program }: EditedRow) => program !== undefined;
const put = (row: EditedRow, fields: Partial<Program>): EditedRow =>
  ({ ...row, node: { ...row.node, ...(fields.name !== undefined && { name: fields.name }) }, program: { ...row.program!, ...fields } });

export function useProgramColumns({ all, nodes, table, waits, now, flip }: ProgramTree, panel: PanelState): ListColumn<EditedRow>[] {
  const t = useTranslations('programs');
  const system = useTranslations('system');
  const common = useTranslations('common');
  const locale = useLocale();
  /** What a program has that waits may be free after the save, so it is not compared with. */
  const othersOf = (code: string) => (all ?? []).filter((program) => program.code !== code && !waits(program.code));
  /** A reserved one that waits is there already. */
  const isTaken = (code: string) => waits(code) && all?.some((other) => other.code === code && other.reserved);
  return [
    {
      key: 'name', header: common('mainName'), minWidth: 210, onNew: true, cell: (row) => <TreeName row={row} now={now(row)} muted={row.program?.reserved} onFlip={flip} />,
      edit: { value: ({ program }) => program?.name ?? '', required: true, most: 100, when: isProgram, put: (row, name) => put(row, { name }) },
    },
    {
      key: 'code', header: system('code'), width: 150, onNew: true, cell: ({ node, program }) => program?.newCode ?? shownCode(node),
      edit: {
        value: ({ program }) => (program ? program.newCode ?? shownCode(program) : ''), required: true, most: 15, upperCase: true, when: isProgram,
        check: (code, row) => wrongProgramCode(code, othersOf(row.program!.code), isNewProgram(row) ? nodes : undefined)
          ?? (code !== row.program!.code && isTaken(code) ? 'codeUsed' : undefined),
        put: (row, newCode) => ({ ...row, program: { ...row.program!, newCode } }),
      },
    },
    {
      key: 'url', header: t('url'), width: 180, onNew: true, cell: (row) => row.program && <UrlLink program={row.program} saved={!row.program.reserved && !isNewProgram(row) && !waits(row.program.code)} />,
      edit: { value: ({ program }) => program?.url ?? '', most: 100, when: isProgram, check: (url, { program }) => wrongUrl(url, othersOf(program!.code)), put: (row, url) => put(row, { url: url || null }) },
    },
    {
      // Only read here: they are set in the panel, which a double click opens.
      key: 'buttons', header: t('controls'), width: 130, wrap: true, onNew: true,
      cell: ({ program }) => program && (program.buttons.map((button) => nameIn(button, locale)).join(', ') || <span className="
        text-muted-foreground
      ">{t('noButtons')}</span>),
      edit: { value: () => '', open: ({ program }) => panel.open(program!.code, { view: 'buttons' }), when: (row) => isProgram(row) && !isNewProgram(row), put: (row) => row },
    },
    {
      key: 'state', header: system('state'), width: 90, cell: ({ program }) => program && (
        <CellSwitch checked={program.active} disabled={program.fixed || table.sending} aria-label={t('turn', { name: program.name })} data-testid={`on-${program.code}`} />
      ),
      edit: {
        toggle: true, field: 'active', value: ({ program }) => String(program?.active ?? false), when: (row) => isProgram(row) && !row.program!.fixed && !isNewProgram(row),
        put: (row, active) => put(row, { active: active === 'true' }),
      },
    },
  ];
}
