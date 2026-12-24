'use client';
import { ExternalLinkIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { create } from 'zustand';
import { DetailList } from '@/common/components/DetailList';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { Notice } from '@/common/components/Notice';
import { PanelButtons } from '@/common/components/PanelButtons';
import { ListWithPanel, RecordPanel, type View } from '@/common/components/RecordPanel';
import { StatusLabel } from '@/common/components/StatusLabel';
import { useAppForm } from '@/common/form';
import { required } from '@/common/form/validators';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { useRecordTab } from '@/common/navigation/useRecordTab';
import { Button } from '@/common/ui/button';
import { Card, CardContent } from '@/common/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';

const CODE = 'RECORD_TRIAL';
type Shipment = { id: number; number: string; customer: string; from: string; to: string; vessel: string; departure: string; terms: string; note: string; open: boolean };
const shipment = (id: number, customer: string, from: string, to: string, vessel: string, open = true): Shipment =>
  ({ id, number: `SHP-26-${String(id).padStart(4, '0')}`, customer, from, to, vessel, departure: `2026-12-${20 + id}`, terms: 'Prepaid', note: '', open });

/** Kept in the browser only: nothing here reaches the backend. */
const useShipments = create<{ all: Shipment[]; save: (one: Shipment) => void }>((set) => ({
  all: [
    shipment(1, 'Blue Wave Shipping', 'Ho Chi Minh City', 'Rotterdam', 'Northern Star 041W'), shipment(2, 'Delta Freight', 'Hai Phong', 'Los Angeles', 'Pacific Dawn 112E'),
    shipment(3, 'Nordic Timber', 'Oslo', 'Singapore', 'Fjord Trader 007E', false), shipment(4, 'Eastgate Trading', 'Singapore', 'Toronto', 'Maple Bridge 220W'),
    shipment(5, 'Green Leaf Foods', 'Da Nang', 'Vancouver', 'Pacific Dawn 114E'),
  ],
  save: (one) => set(({ all }) => ({ all: all.map((other) => (other.id === one.id ? one : other)) })),
}));

const table = <T extends { id: number }>(columns: Record<string, (row: T) => string>, rows: T[]) => (
  <CargoListGrid columns={Object.entries(columns).map(([header, cell]): ListColumn<T> => ({ key: header, header, cell }))} rowKey={(row) => row.id} empty="Nothing yet."
    query={{ data: { data: rows, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }} />
);
const Containers = () => table({ Number: (c) => c.number, Type: (c) => c.type, Weight: (c) => c.weight }, [
  { id: 1, number: 'CPLU 204815 3', type: '40HC', weight: '21,400 kg' }, { id: 2, number: 'CPLU 204816 9', type: '40HC', weight: '19,850 kg' }, { id: 3, number: 'CPLU 771020 4', type: '20GP', weight: '12,100 kg' },
]);
const Charges = () => table({ Charge: (c) => c.name, Buying: (c) => c.buy, Selling: (c) => c.sell }, [
  { id: 1, name: 'Ocean freight', buy: 'USD 2,400.00', sell: 'USD 2,900.00' }, { id: 2, name: 'Terminal handling', buy: 'USD 380.00', sell: 'USD 420.00' }, { id: 3, name: 'Documents', buy: 'USD 30.00', sell: 'USD 45.00' },
]);
const Documents = () => table({ Document: (d) => d.name, State: (d) => d.state }, [{ id: 1, name: 'Bill of lading', state: 'Draft' }, { id: 2, name: 'Packing list', state: 'Received' }]);
const History = () => (
  <ol className="grid gap-4">
    {['Changed · Anna Berg · 24/12/2026 09:12', 'Changed · Olivia Operation · 23/12/2026 16:40', 'Created · Olivia Operation · 22/12/2026 10:05'].map((line) => (
      <li key={line} className="border-b border-border pb-4 last:border-0">{line}</li>
    ))}
  </ol>
);
const VIEWS: View[] = [
  { key: 'containers', name: 'Containers', content: <Containers /> }, { key: 'charges', name: 'Charges', content: <Charges /> },
  { key: 'documents', name: 'Documents', content: <Documents /> }, { key: 'history', name: 'History', content: <History /> },
];

/** To read, and with a button to change. `wide` has the room of a whole tab. */
function Details({ one, editing, onDone, wide = false }: { one: Shipment; editing: boolean; onDone: () => void; wide?: boolean }) {
  const save = useShipments((state) => state.save);
  const [saved, setSaved] = useState(false);
  const form = useAppForm({
    defaultValues: one,
    onSubmit: ({ value }) => { save(value); setSaved(true); onDone(); },
  });
  if (!editing) {
    return (
      <>
        {saved && <Notice tone="success">Saved, in this browser only.</Notice>}
        <DetailList items={[
          { label: 'Customer', value: one.customer }, { label: 'From', value: one.from }, { label: 'To', value: one.to }, { label: 'Vessel', value: one.vessel },
          { label: 'Departure', value: one.departure }, { label: 'Terms', value: one.terms }, { label: 'Note', value: one.note || null },
        ]} />
      </>
    );
  }
  return (
    <form.AppForm>
      <form.Frame className="grid gap-4">
        <form.Fields canWrite className={wide ? 'grid grid-cols-3 items-start' : undefined}>
          <form.AppField name="customer" validators={{ onSubmit: required }}>{(field) => <field.TextInput label="Customer" />}</form.AppField>
          <form.AppField name="from">{(field) => <field.TextInput label="From" />}</form.AppField>
          <form.AppField name="to">{(field) => <field.TextInput label="To" />}</form.AppField>
          <form.AppField name="vessel">{(field) => <field.TextInput label="Vessel" />}</form.AppField>
          <form.AppField name="departure">{(field) => <field.DateInput label="Departure" />}</form.AppField>
          <form.AppField name="terms">{(field) => <field.TextInput label="Terms" />}</form.AppField>
          <form.AppField name="note">{(field) => <field.TextAreaInput label="Note" className={wide ? 'col-span-3' : undefined} />}</form.AppField>
        </form.Fields>
        <form.Buttons canWrite onCancel={() => { form.reset(one); onDone(); }} />
      </form.Frame>
    </form.AppForm>
  );
}
const Status = ({ open }: { open: boolean }) => <StatusLabel tone={open ? 'success' : 'neutral'}>{open ? 'Open' : 'Closed'}</StatusLabel>;

/** Both ways to open a record (ADR 0026), to compare them: beside the list, and from there in a tab of its own. */
export function RecordTrialList({ search }: Pick<ScreenProps, 'search'>) {
  const all = useShipments((state) => state.all);
  const panel = useRecordPanel(CODE, search);
  const columns: ListColumn<Shipment>[] = [
    { key: 'number', header: 'Number', cell: (s) => <span className="font-medium">{s.number}</span> },
    { key: 'customer', header: 'Customer', cell: (s) => s.customer },
    { key: 'from', header: 'From', cell: (s) => s.from },
    { key: 'to', header: 'To', cell: (s) => s.to },
    { key: 'status', header: 'Status', cell: (s) => <Status open={s.open} /> },
  ];
  const actions = useRecordActions<Shipment>(panel, { id: (s) => s.id, name: (s) => s.number, canEdit: () => true });
  return (
    <ListWithPanel panel={panel} record={<Beside key={panel.id} id={panel.id} panel={panel} />}>
      <h1 className="text-xl font-semibold">Record trial</h1>
      <Notice tone="info">Sample shipments. The button of a row opens it beside the list. “Open in a tab” in the panel gives it a tab of its own.</Notice>
      <CargoListGrid columns={columns} rowKey={(s) => s.id} actions={actions} empty="Nothing." query={{ data: { data: all, meta: null }, error: null, isPlaceholderData: false, refetch: () => {} }} />
    </ListWithPanel>
  );
}

function Beside({ id, panel }: { id: string; panel: ReturnType<typeof useRecordPanel> }) {
  const nav = useNavigate();
  const [editing, setEditing] = useState(false);
  const one = useShipments((state) => state.all).find((other) => String(other.id) === id);
  if (!one) return <RecordPanel panel={panel} title="Shipment"><Notice tone="error">There is no such shipment.</Notice></RecordPanel>;
  return (
    <RecordPanel panel={panel} title={one.number} note={one.customer} status={<Status open={one.open} />} views={VIEWS} onEdit={editing ? undefined : () => setEditing(true)}>
      {!editing && <PanelButtons><Button variant="outline" data-testid="action-open-tab" onClick={() => nav.push(`${CODE}_${id}`)}><ExternalLinkIcon aria-hidden />Open in a tab</Button></PanelButtons>}
      <Details one={one} editing={editing} onDone={() => setEditing(false)} />
    </RecordPanel>
  );
}

export function RecordTrialTab({ id, tabKey }: ScreenProps) {
  const [editing, setEditing] = useState(false);
  const one = useShipments((state) => state.all).find((other) => String(other.id) === id);
  useRecordTab(CODE, tabKey, one?.number ?? 'Shipment');
  if (!one) return <Notice tone="error">There is no such shipment.</Notice>;
  return (
    <div className="grid gap-4">
      <header className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{one.number}</h1>
        <Status open={one.open} />
        {!editing && <Button variant="outline" size="sm" className="ml-auto" data-testid="action-edit" onClick={() => setEditing(true)}><PencilIcon aria-hidden />Edit</Button>}
      </header>
      <Card><CardContent className="grid gap-4"><Details one={one} editing={editing} onDone={() => setEditing(false)} wide /></CardContent></Card>
      <Tabs defaultValue="containers" className="gap-4">
        <TabsList variant="line" className="w-full justify-start border-b border-border">
          {VIEWS.map(({ key, name }) => <TabsTrigger key={key} value={key} className="flex-none">{name}</TabsTrigger>)}
        </TabsList>
        {VIEWS.map(({ key, content }) => <TabsContent key={key} value={key}>{content}</TabsContent>)}
      </Tabs>
    </div>
  );
}
