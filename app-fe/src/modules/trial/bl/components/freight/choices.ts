import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { usePlaces } from '@/common/form/places';
import type { LineChoices } from '@/common/gate/lines';
import { containersByType } from '../../freight/quantities';
import type { BillFacts } from '../../freight/quantities';
import type { BlCharge, BlTerm, FreightSide, FreightTable, FreightUnit } from '../../types';

const UNITS: FreightUnit[] = ['BILL', 'CONTAINER', 'CBM', 'KG', 'TON', 'REVENUE_TON', 'TRUCK'];
const SIDES: FreightSide[] = ['DEBIT', 'CREDIT'];
const TERMS: BlTerm[] = ['PREPAID', 'COLLECT'];
const CONTAINER_TYPES = ['20GP', '40GP', '40HC', '45HC', '20RF', '40RF'];

/** What the columns of one table offer. `getBill` must stay the same function. */
export function useFreightChoices(table: FreightTable, charges: BlCharge[], getBill: () => BillFacts): LineChoices {
  const t = useTranslations('demoBl.freight');
  const { currencies } = usePlaces();
  return useMemo(() => ({
    code: charges.filter(({ tables }) => tables.includes(table)).map(({ code, name }) => ({ value: code, label: `${code} · ${name}` })),
    side: SIDES.map((value) => ({ value, label: t(`sides.${value}`) })),
    unit: UNITS.map((value) => ({ value, label: t(`units.${value}`) })),
    term: TERMS.map((value) => ({ value, label: t(`terms.${value}`) })),
    currency: currencies,
    // Asked when a cell is opened, so that a container of another tab is among them at once. Those on the bill come first.
    containerType: () => [...new Set([...containersByType(getBill()).keys(), ...CONTAINER_TYPES])].filter(Boolean).map((type) => ({ value: type, label: type })),
  }), [t, table, charges, currencies, getBill]);
}
