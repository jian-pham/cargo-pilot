'use client';
import { InfoIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useMemo } from 'react';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { Checkbox } from '@/common/ui/checkbox';
import { FieldLabel } from '@/common/ui/field';
import { toggle } from './rights';
import type { RoleControl } from './types';

type Row = { program: string; name: string; controls: RoleControl[] };
type Props = { controls: RoleControl[]; chosen: string[]; disabled: boolean; onChange: (chosen: string[]) => void };

/** A row for each screen and a box for each thing that can be done there. */
export function RightsTable({ controls, chosen, disabled, onChange }: Props) {
  const t = useTranslations('rights');
  const id = useId();
  const other = t('otherRights');
  // The grid takes a new array for new rows, so it gets the same one while only the boxes change.
  const query = useMemo(() => {
    const rows = new Map<string, Row>();
    for (const control of controls) {
      const program = control.programCode ?? '';
      if (!rows.has(program)) rows.set(program, { program, name: control.programName ?? other, controls: [] });
      rows.get(program)!.controls.push(control);
    }
    return { data: { data: [...rows.values()], meta: null }, error: null, isPlaceholderData: false, refetch: () => {} };
  }, [controls, other]);
  const columns: ListColumn<Row>[] = [
    { key: 'screen', header: t('screen'), cell: (row) => row.name, width: 220 },
    {
      key: 'rights', header: t('rights'), wrap: true,
      cell: (row) => (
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
  return <CargoListGrid columns={columns} query={query} rowKey={(row) => row.program} empty="" />;
}
