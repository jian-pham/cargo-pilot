'use client';
import { useTranslations } from 'next-intl';
import { type RefObject, useContext, useEffect, useMemo, useState } from 'react';
import { RefusalContext } from '@/common/form/context';
import { useOpts } from '@/common/logic/opts';
import type { GridApi } from '@/common/grid/CargoDataGrid';
import { type EditedLine, MOST_LINES, refusedLines, wrongLines } from './lines';

/** Which cells are wrong, also marked in the table, and whether their number is. `own`: found by the form itself, before anything was sent. */
export function useWrongCells(grid: RefObject<GridApi<EditedLine> | null>, lines: EditedLine[], own: boolean) {
  const t = useTranslations('trialBill');
  const hasPercent = useOpts().shows('vatPercent', 'grid');
  const fieldErrors = useTranslations('fieldErrors');
  const refusal = useContext(RefusalContext);
  // The backend counts the lines as they were sent. What was removed or corrected since is not wrong any more.
  const [sent, setSent] = useState({ refusal, lines });
  if (sent.refusal !== refusal) setSent({ refusal, lines });
  const wrong = useMemo(() => {
    if (own) return wrongLines(lines, hasPercent).map((one) => ({ ...one, id: lines[one.line]!.id, message: fieldErrors(one.code ?? 'invalid') }));
    return refusedLines(sent.refusal).flatMap(({ line, field, message = '' }) => {
      const was = sent.lines[line];
      const at = lines.findIndex(({ id }) => id === was?.id);
      return was && at >= 0 && lines[at]![field] === was[field] ? [{ line: at, field, id: was.id, message }] : [];
    });
  }, [own, lines, sent, hasPercent, fieldErrors]);
  const count = !own ? null : lines.length === 0 ? t('noLines') : lines.length > MOST_LINES ? t('tooMany', { most: MOST_LINES }) : null;
  useEffect(() => {
    if (wrong.length) grid.current?.showErrors(wrong.map(({ id, field, message }) => ({ rowId: String(id), colId: field, message })), { focus: false });
  }, [wrong, grid]);
  return { wrong, count };
}
