import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { type ColumnDef, CargoDataGrid } from '@/common/grid/CargoDataGrid';
import { CargoListGrid, type ListColumn } from '@/common/grid/CargoListGrid';
import { TableButtons } from '@/common/grid/TableButtons';
import { useTableEditing } from '@/common/grid/tableEditing';
import { Toaster } from '@/common/ui/sonner';
import { FreightTrial } from '@/shell/trial/FreightTrial';

type Charge = { id: number; name: string; currency: string; amount: number };
const COLUMNS: ColumnDef<Charge>[] = [
  { field: 'name', header: 'Charge', width: 220 }, { field: 'currency', header: 'Currency', width: 100 },
  { field: 'amount', header: 'Amount', type: 'number', width: 140, aggregate: 'sum' },
];
const ROWS: Charge[] = ['Ocean freight', 'Terminal handling', 'Documents', 'Trucking', 'Customs'].map((name, i) => ({ id: i + 1, name, currency: 'USD', amount: 1200 / (i + 1) }));

function Charges({ editable, footer }: { editable: boolean; footer: boolean }) {
  // Editing writes into the rows, so each grid has copies.
  const [rows] = useState(() => ROWS.map((row) => ({ ...row })));
  return <CargoDataGrid<Charge> className="h-72" columns={COLUMNS} rowData={rows} getRowId={(row) => row.id} editable={editable} footer={footer} />;
}

type Port = { id: number; code: string; name: string };
const PORTS: Port[] = [['VNSGN', 'Ho Chi Minh City'], ['SGSIN', 'Singapore'], ['NLRTM', 'Rotterdam']].map(([code, name], i) => ({ id: i + 1, code: code!, name: name! }));
const PORT_COLUMNS: ListColumn<Port>[] = [
  { key: 'code', header: 'Code', cell: (port) => port.code, edit: { required: true, most: 5, upperCase: true, value: (port) => port.code, put: (port, code) => ({ ...port, code }) } },
  { key: 'name', header: 'Name', cell: (port) => port.name, edit: { required: true, most: 60, value: (port) => port.name, put: (port, name) => ({ ...port, name }) } },
];
const keyOfPort = (port: Port) => (port.id > 0 ? String(port.id) : `new${port.id}`);
const blankPort = (n: number): Port => ({ id: -n, code: '', name: '' });

function Ports({ start }: { start: Port[] }) {
  const [client] = useState(() => new QueryClient());
  const [ports, setPorts] = useState(start);
  const table = useTableEditing<Port>({ rowKey: keyOfPort, blank: blankPort, name: (port) => port.code,
    submit: async ({ added, changed }) => setPorts((now) => [...added.map((port, i) => ({ ...port, id: now.length + i + 1 })), ...now.map((port) => changed.find(({ id }) => id === port.id) ?? port)]) });
  const [answer, setAnswer] = useState({ ports, data: { data: ports } });
  if (answer.ports !== ports) setAnswer({ ports, data: { data: ports } });
  return (
    <QueryClientProvider client={client}>
      <div className="grid gap-4">
        <div className="flex justify-end"><TableButtons table={table} /></div>
        <CargoListGrid columns={PORT_COLUMNS} query={{ data: answer.data as never, error: null, isPlaceholderData: false, refetch: () => {} }} rowKey={keyOfPort} table={table} empty="No port yet." />
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}

/**
 * Only what the application uses of the grid. For everything else see **gridnova (all features)** at the bottom of the menu: run
 * `pnpm storybook` in the gridnova repository, which answers at http://localhost:6006.
 */
const meta = { title: 'Data grid/In this application', component: Charges, args: { editable: false, footer: false } } satisfies Meta<typeof Charges>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ReadAndSort: Story = {};
export const EditWithTotals: Story = { args: { editable: true, footer: true } };
/** Cells are edited and saved together (ADR 0030). "New" adds a row and chooses its first cell; the table, its columns and the buttons stay where they are. */
export const TableSavedAsAWhole: Story = { render: () => <Ports start={PORTS} /> };
/** Without a row it is as high as with many. */
export const TableWithoutRows: Story = { render: () => <Ports start={[]} /> };
/** Two levels of headings, a locked row, and pasting rows from Excel. */
export const FreightLines: Story = { render: () => <FreightTrial /> };
