'use client';
import { ExternalLinkIcon } from 'lucide-react';
import { useState } from 'react';
import { Notice } from '@/common/components/feedback/Notice';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import { ListWithPanel, RecordPanel } from '@/common/components/record/RecordPanel';
import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import { useRecordActions } from '@/common/grid/useRecordActions';
import { useNavigate } from '@/common/navigation/links';
import type { ScreenProps } from '@/common/navigation/page';
import { useRecordPanel } from '@/common/navigation/useRecordPanel';
import { Button } from '@/common/ui/button';
import { Details, Status } from './Details';
import { CODE, type Shipment, useShipments } from './shipments';
import { VIEWS } from './views';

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
  const actions = useRecordActions<Shipment>(panel, { id: (s) => s.id });
  return (
    <ListWithPanel panel={panel} record={<Beside key={panel.id} id={panel.id} panel={panel} />}>
      <h1 className="text-xl font-semibold">Record trial</h1>
      <Notice tone="info">Sample shipments. “Detail” in the menu of a right click opens a row beside the list. “Open in a tab” in the panel gives it a tab of its own.</Notice>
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
