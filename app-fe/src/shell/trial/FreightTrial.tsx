'use client';
import { useMemo, useRef, useState } from 'react';
import { type ColumnDef, CargoDataGrid, type GridApi } from '@/common/grid/CargoDataGrid';
import { Button } from '@/common/ui/button';

type Line = { id: number; charge: string; currency: string; buyQty: number | null; buyRate: number | null; sellQty: number | null; sellRate: number | null; invoiced: boolean };

const START: Line[] = [
  { id: 1, charge: 'Ocean freight', currency: 'USD', buyQty: 2, buyRate: 1200.1, sellQty: 2, sellRate: 1450.2, invoiced: true },
  { id: 2, charge: 'Terminal handling', currency: 'USD', buyQty: 2, buyRate: 0.1, sellQty: 2, sellRate: 0.2, invoiced: false },
  { id: 3, charge: 'Documents', currency: 'USD', buyQty: 1, buyRate: 30, sellQty: 1, sellRate: 45, invoiced: false },
  { id: 4, charge: 'Trucking', currency: 'USD', buyQty: 1, buyRate: 210, sellQty: 1, sellRate: 260, invoiced: false },
];

let added = 0;
/** Not known to the backend yet, so its number is below zero. */
const emptyLine = (): Line => ({ id: --added, charge: '', currency: '', buyQty: null, buyRate: null, sellQty: null, sellRate: null, invoiced: false });

/** What a freight screen asks of the grid (ADR 0012): editing, pasting rows, locked rows, a heading of two levels, totals. */
export function FreightTrial() {
  const grid = useRef<GridApi<Line>>(null);
  const [rows] = useState(() => START.map((line) => ({ ...line })));
  const [shown, setShown] = useState('');
  // The grid drops pasted lines that do not fit, without a word. So make room first.
  const makeRoom = (needed: number) => {
    const missing = needed - (grid.current?.getDisplayedRowCount() ?? needed);
    if (missing > 0) grid.current?.addRows(Array.from({ length: missing }, emptyLine), { index: -1, focus: false });
  };
  const columns = useMemo<ColumnDef<Line>[]>(() => [
    { field: 'charge', header: 'Charge', width: 180 },
    { field: 'currency', header: 'Currency', width: 90 },
    { header: 'Buying', children: [
      { field: 'buyQty', header: 'Quantity', type: 'number', width: 100 },
      { field: 'buyRate', header: 'Rate', type: 'number', width: 120, aggregate: 'sum' },
    ] },
    { header: 'Selling', children: [
      { field: 'sellQty', header: 'Quantity', type: 'number', width: 100 },
      { field: 'sellRate', header: 'Rate', type: 'number', width: 120, aggregate: 'sum' },
    ] },
  ], []);
  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold">Freight trial</h1>
      <CargoDataGrid<Line> ref={grid} onBeforePaste={({ range, data }) => makeRoom(range.startRow + data.length)} columns={columns} rowData={rows} getRowId={(line) => line.id} footer editable rowClass={(node) => (node.data?.invoiced ? 'opacity-60' : undefined)}
        defaultColumn={{ editable: ({ row }) => !row.invoiced }} />
      <Button variant="outline" className="justify-self-start" onClick={() => setShown(JSON.stringify(grid.current?.getRowData()))}>Show the rows</Button>
      <output data-testid="rows" className="text-xs break-all">{shown}</output>
    </div>
  );
}
