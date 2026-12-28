'use client';
import { cn } from 'cn';
import { InfoIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useMemo } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Checkbox } from '@/common/ui/checkbox';
import { FieldLabel } from '@/common/ui/field';
import { type RightsRow, rowsOf, stateOf, toggle, toggleAll } from './rights';
import type { Places, RoleControl } from './types';

type Props = {
  controls: RoleControl[]; chosen: string[]; disabled: boolean; onChange: (chosen: string[]) => void;
  /** Where the screens stand in the menu. `undefined` while that is on its way. */
  places: Places | undefined;
};

/** A row for each screen, below its area and group, and a box for each thing that can be done there. The box of an area or group stands for all that is below it. */
export function RightsTable({ controls, chosen, disabled, onChange, places }: Props) {
  const t = useTranslations('rights');
  const id = useId();
  const other = t('otherRights');
  // The grid takes a new array for new rows, so it gets the same one while only the boxes change.
  const query = useMemo(
    () => ({ data: places && { data: rowsOf(controls, places, other), meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }),
    [controls, places, other],
  );
  const heading = ({ key, kind, code, name, controls: below }: RightsRow) => {
    const state = stateOf(below, chosen);
    return (
      <span className={cn('flex items-center gap-2', kind === 'GROUP' && 'pl-6')}>
        <Checkbox id={`${id}-${key}`} data-testid={`rights-${code}`} aria-label={t('allOf', { name })} disabled={disabled} checked={state === 'all'} indeterminate={state === 'some'}
          onCheckedChange={(checked) => onChange(toggleAll(controls, chosen, below, checked))} />
        <FieldLabel htmlFor={`${id}-${key}`} className="block min-w-0 truncate">{name}</FieldLabel>
      </span>
    );
  };
  const columns: ListColumn<RightsRow>[] = [
    { key: 'screen', header: t('screen'), width: 220, cell: (row) => (row.kind === 'PROGRAM' ? <span className={row.depth ? 'pl-12' : undefined}>{row.name}</span> : heading(row)) },
    {
      key: 'rights', header: t('rights'), wrap: true,
      cell: (row) => row.kind === 'PROGRAM' && (
        <span className="flex flex-wrap gap-x-6 gap-y-2">
          {row.controls.map(({ code, name, shared }) => (
            <span key={code} className="flex items-center gap-2">
              <Checkbox id={`${id}-${code}`} data-testid={`right-${code}`} disabled={disabled} checked={chosen.includes(code)}
                onCheckedChange={(checked) => onChange(toggle(controls, chosen, code, checked))} />
              <FieldLabel htmlFor={`${id}-${code}`}>{name}</FieldLabel>
              {shared && <span title={t('shared')} data-testid={`shared-${code}`}><InfoIcon role="img" aria-label={t('shared')} className="
                size-3.5 text-muted-foreground
              " /></span>}
            </span>
          ))}
        </span>
      ),
    },
  ];
  return <CargoListGrid columns={columns} query={query} rowKey={(row) => row.key} empty="" />;
}
