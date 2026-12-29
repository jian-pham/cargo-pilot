import { type ListColumn, CargoListGrid } from '@/common/grid/CargoListGrid';
import type { View } from '@/common/components/record/RecordPanel';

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
export const VIEWS: View[] = [
  { key: 'containers', name: 'Containers', content: <Containers /> }, { key: 'charges', name: 'Charges', content: <Charges /> },
  { key: 'documents', name: 'Documents', content: <Documents /> }, { key: 'history', name: 'History', content: <History /> },
];
