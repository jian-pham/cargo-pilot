import type { useTranslations } from 'next-intl';
import type { SaveQuestion } from '@/common/components/feedback/saveQuestion';
import type { TableChanges } from '@/common/grid/tableEditing';
import { shownCode } from '@/common/navigation/address';
import type { EditedRow } from './new-program';
import type { ProgramChanges } from './types';

/** Another code was typed for a program that is there. */
const isRecoded = ({ program }: EditedRow) => program!.newCode !== undefined && program!.newCode !== shownCode(program!);

/** Before saving: turning one off counts for every company at once, so the question says it. */
export function turningOffQuestion({ changed, before }: TableChanges<EditedRow>, t: ReturnType<typeof useTranslations<'programs'>>): SaveQuestion | undefined {
  const off = changed.flatMap(({ program }, i) => (!program!.active && before[i]!.program!.active ? [program!] : []));
  if (!off[0]) return undefined;
  const names = off.map(({ name }) => name).join(', ');
  return {
    title: off.length > 1 ? t('offManyTitle', { count: off.length }) : t('offTitle', { name: names }),
    text: off.length > 1 ? t('offManyText', { names }) : off[0].sold ? t('offText', { count: off[0].packages }) : t('offEveryText'), action: t('turnOff'), danger: true,
  };
}

/** As they are sent: of a changed one only what was changed. */
export const toSend = ({ added, changed, before, deleted }: TableChanges<EditedRow>): ProgramChanges => ({
  added: added.map(({ program }) => ({ code: program!.newCode!, name: program!.name, url: program!.url ?? '' })),
  deleted: deleted.map(({ program }) => ({ code: program!.code, version: program!.version })),
  changed: changed.map((row, i) => {
    const [now, was] = [row.program!, before[i]!.program!];
    return {
      code: now.code, version: now.version,
      ...(now.name !== was.name && { name: now.name }), ...(isRecoded(row) && { newCode: now.newCode }),
      ...(now.active !== was.active && { active: now.active }), ...(now.url !== was.url && { url: now.url ?? '' }),
    };
  }),
});

/** Whether nothing has this code any more after the save. One that was added gets another code also inside, the others keep theirs. */
export const isGone = (code: string, { changed, deleted }: TableChanges<EditedRow>) =>
  [...deleted, ...changed.filter((row) => row.program!.own && isRecoded(row))].some(({ program }) => program!.code === code);
