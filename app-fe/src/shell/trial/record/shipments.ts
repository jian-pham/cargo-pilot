import { create } from 'zustand';

export const CODE = 'RECORD_TRIAL';
export type Shipment = { id: number; number: string; customer: string; from: string; to: string; vessel: string; departure: string; terms: string; note: string; open: boolean };
const shipment = (id: number, customer: string, from: string, to: string, vessel: string, open = true): Shipment =>
  ({ id, number: `SHP-26-${String(id).padStart(4, '0')}`, customer, from, to, vessel, departure: `2026-12-${20 + id}`, terms: 'Prepaid', note: '', open });

/** Kept in the browser only: nothing here reaches the backend. */
export const useShipments = create<{ all: Shipment[]; save: (one: Shipment) => void }>((set) => ({
  all: [
    shipment(1, 'Blue Wave Shipping', 'Ho Chi Minh City', 'Rotterdam', 'Northern Star 041W'), shipment(2, 'Delta Freight', 'Hai Phong', 'Los Angeles', 'Pacific Dawn 112E'),
    shipment(3, 'Nordic Timber', 'Oslo', 'Singapore', 'Fjord Trader 007E', false), shipment(4, 'Eastgate Trading', 'Singapore', 'Toronto', 'Maple Bridge 220W'),
    shipment(5, 'Green Leaf Foods', 'Da Nang', 'Vancouver', 'Pacific Dawn 114E'),
  ],
  save: (one) => set(({ all }) => ({ all: all.map((other) => (other.id === one.id ? one : other)) })),
}));
