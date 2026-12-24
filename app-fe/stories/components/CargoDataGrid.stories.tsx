import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { type ColumnDef, CargoDataGrid } from '@/common/grid/CargoDataGrid';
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

/**
 * Only what the application uses of the grid. For everything else see **gridnova (all features)** at the bottom of the menu: run
 * `pnpm storybook` in the gridnova repository, which answers at http://localhost:6006.
 */
const meta = { title: 'Data grid/In this application', component: Charges, args: { editable: false, footer: false } } satisfies Meta<typeof Charges>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ReadAndSort: Story = {};
export const EditWithTotals: Story = { args: { editable: true, footer: true } };
/** Two levels of headings, a locked row, and pasting rows from Excel. */
export const FreightLines: Story = { render: () => <FreightTrial /> };
