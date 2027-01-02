'use client';
import { ChevronDownIcon, CopyIcon, LayoutGridIcon, type LucideIcon, Maximize2Icon, Minimize2Icon, PrinterIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useGateButton } from '@/common/gate/GateButton';
import type { OwnButtons } from '@/common/gate/LineTable';
import { Button } from '@/common/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';
import { Separator } from '@/common/ui/separator';
import type { Around } from '../../freight/fill';
import type { BlFee, FreightTable } from '../../types';
import { type BilledParty, type FreightHandles, useFreightActions } from './useFreightActions';

type Invoicing = 'createReceivable' | 'createNote' | 'createPayable' | 'viewInvoice';
type Filling = 'copyToAgent' | 'copyToLocal' | 'printDebit' | 'printPayable' | 'usual';
const ICONS: Record<Filling, LucideIcon> = { copyToAgent: CopyIcon, copyToLocal: CopyIcon, printDebit: PrinterIcon, printPayable: PrinterIcon, usual: LayoutGridIcon };
/** The buttons above each table: what makes invoices of its lines, what adds a fee, what fills in lines, and whose usual charges can be taken. */
const BUTTONS: Record<FreightTable, { invoicing: Invoicing[]; fees: BlFee[]; filling: Filling[]; usualFor: BilledParty[] }> = {
  charges: { invoicing: ['createReceivable', 'viewInvoice'], fees: ['PORT'], filling: ['copyToAgent', 'printDebit', 'usual'], usualFor: ['customer', 'consignee'] },
  agentCharges: { invoicing: ['createNote', 'viewInvoice'], fees: [], filling: ['copyToLocal', 'usual'], usualFor: ['agent'] },
  costs: { invoicing: ['createPayable', 'viewInvoice'], fees: ['PORT', 'TRUCK'], filling: ['copyToAgent', 'printPayable', 'usual'], usualFor: ['carrier', 'agent'] },
};

type Props = { name: FreightTable; own: OwnButtons; aroundOf: (table: FreightTable) => Around; handles: FreightHandles; tall: boolean; onTall: (tall: boolean) => void };

export function FreightButtons({ name, own: { add, remove, rests }, aroundOf, handles, tall, onTall }: Props) {
  const t = useTranslations('demoBl');
  const actions = useFreightActions(name, aroundOf, handles);
  const fees = { PORT: { key: 'portFee', ...useGateButton('portFee') }, TRUCK: { key: 'truckFee', ...useGateButton('truckFee') } } as const;
  const { invoicing, fees: ownFees, filling, usualFor } = BUTTONS[name];
  const divider = <Separator orientation="vertical" className="mx-1 h-6! self-center!" />;
  const height = t(tall ? 'freight.lower' : 'freight.taller');
  const runOf = (key: Filling) => (key === 'printDebit' || key === 'printPayable' ? () => actions.notBuilt(t(`freight.${key}`)) : actions[key]);
  return (
    <>
      {invoicing.map((key) => (
        <Button key={key} size="sm" variant="secondary" disabled={rests} data-testid={`action-${name}-${key}`} onClick={() => actions.notBuilt(t(`freight.${key}`))}>{t(`freight.${key}`)}</Button>
      ))}
      {ownFees.map((fee) => {
        const { key, shown, locked } = fees[fee];
        return shown && <Button key={key} size="sm" variant="secondary" disabled={rests || locked} data-testid={`action-${name}-${key}`} onClick={() => actions.fee(fee)}>{t(`freight.${key}`)}</Button>;
      })}
      {divider}
      {add}{remove}
      {filling.map((key) => {
        const Icon = ICONS[key];
        return <Button key={key} size="sm" variant="outline" disabled={rests} data-testid={`action-${name}-${key}`} onClick={runOf(key)}><Icon aria-hidden />{t(`freight.${key}`)}</Button>;
      })}
      {/* Together, so that the last button never stands alone on a line. */}
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger disabled={rests} render={<Button size="sm" variant="secondary" data-testid={`action-${name}-usualFor`} />}>{t('freight.usualFor')}<ChevronDownIcon aria-hidden /></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {usualFor.map((party) => <DropdownMenuItem key={party} data-testid={`action-${name}-usualFor-${party}`} onClick={() => actions.usualFor(party)}>{t(party)}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        {divider}
        {/* No native button: that one rests with the fields, and who may only read wants to see more lines too. */}
        <Button nativeButton={false} render={<div />} size="icon-sm" variant="ghost" aria-label={height} title={height} data-testid={`action-${name}-height`} onClick={() => onTall(!tall)}>
          {tall ? <Minimize2Icon aria-hidden /> : <Maximize2Icon aria-hidden />}
        </Button>
      </div>
    </>
  );
}
