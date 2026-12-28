'use client';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { Button } from '@/common/ui/button';

type Props = {
  /** What the two are called, such as "Move Places up". */
  up: string; down: string;
  first: boolean; last: boolean; onMove: (by: 1 | -1) => void;
  /** Behind the names for tests, where a line has more than one pair of them. */
  testId?: string;
};

/** The arrows that move a line, for whoever does not drag. */
export function MoveButtons({ up, down, first, last, onMove, testId = '' }: Props) {
  return (
    <>
      <Button variant="ghost" size="icon-sm" data-testid={`action-up${testId}`} disabled={first} aria-label={up} title={up} onClick={() => onMove(-1)}><ArrowUpIcon aria-hidden /></Button>
      <Button variant="ghost" size="icon-sm" data-testid={`action-down${testId}`} disabled={last} aria-label={down} title={down} onClick={() => onMove(1)}><ArrowDownIcon aria-hidden /></Button>
    </>
  );
}
