import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';
import { type Cells, type Line, textOf } from '@/common/gate/lines';
import type { LineHandle } from '@/common/gate/LineTable';
import type { Around } from '../../freight/fill';
import { copiedLines, feeLines, usualLines } from '../../freight/make';
import type { BlFee, FreightSide, FreightTable } from '../../types';

export type FreightHandles = Record<FreightTable, RefObject<LineHandle | null>>;
/** Who can be billed by "Default by TP", by the name of the box. */
export type BilledParty = 'customer' | 'consignee' | 'agent' | 'carrier';
type Move = { to: FreightTable; side?: FreightSide; lines: Line[] };

/** What the buttons of one table do. Each says what came of it. */
export function useFreightActions(name: FreightTable, aroundOf: (table: FreightTable) => Around, handles: FreightHandles) {
  const t = useTranslations('demoBl');
  const say = (...texts: string[]) => void import('@/common/ui/sonner').then(({ toast }) => toast.info(texts.join(' ')));
  const add = (make: (around: Around, lines: Line[]) => Cells[]) => {
    const table = handles[name].current;
    if (!table) return;
    const made = make(aroundOf(name), table.lines());
    if (made.length) table.add(made);
    say(made.length ? t('freight.added', { count: made.length }) : t('freight.nothingNew'));
  };
  const copy = (moves: Move[]) => {
    if (!moves.some(({ lines }) => lines.length)) return say(t('freight.nothingTicked'));
    let count = 0;
    const left: string[] = [];
    for (const { to, side, lines } of moves) {
      if (!lines.length) continue;
      const target = handles[to].current;
      if (!target) {
        left.push(t('freight.notShown', { table: t(to), codes: [...new Set(lines.map(({ code }) => textOf(code) || '–'))].join(', ') }));
        continue;
      }
      const { made, leftOut } = copiedLines(aroundOf(to), lines, target.lines(), side);
      if (made.length) target.add(made);
      if (leftOut.length) left.push(t('freight.leftOut', { table: t(to), codes: leftOut.join(', ') }));
      count += made.length;
    }
    say(t('freight.added', { count }), ...left);
  };
  const ticked = () => handles[name].current?.ticked() ?? [];
  return {
    notBuilt: (button: string) => say(t('freight.notBuilt', { name: button })),
    fee: (fee: BlFee) => add((around, lines) => feeLines(around, lines, fee)),
    usual: () => add((around, lines) => usualLines(around, lines)),
    usualFor: (who: BilledParty) => {
      const party = aroundOf(name).bill[who];
      if (!party) return say(t('freight.noParty', { party: t(who) }));
      add((around, lines) => usualLines(around, lines, party));
    },
    copyToAgent: () => copy([{ to: 'agentCharges', side: name === 'charges' ? 'DEBIT' : 'CREDIT', lines: ticked() }]),
    copyToLocal: () => {
      const lines = ticked();
      const credits = lines.filter(({ side }) => side === 'CREDIT');
      copy([{ to: 'charges', lines: credits }, { to: 'costs', lines: lines.filter((line) => !credits.includes(line)) }]);
    },
  };
}
