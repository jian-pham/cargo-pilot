import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { Calendar } from '@/common/ui/calendar';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/common/ui/combobox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/common/ui/select';

const PORTS = [
  { value: 'DEHAM', label: 'DEHAM – Hamburg' }, { value: 'NLRTM', label: 'NLRTM – Rotterdam' },
  { value: 'SGSIN', label: 'SGSIN – Singapore' }, { value: 'USLAX', label: 'USLAX – Los Angeles' },
];

const meta = { title: 'Basic/Choosing', component: Select } satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

/** For a short list that is known. */
export const SelectOne: Story = {
  render: () => (
    <Select items={PORTS}>
      <SelectTrigger aria-label="Port" className="w-64"><SelectValue placeholder="Choose…" /></SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>{PORTS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
    </Select>
  ),
};
/** For a long list, searched by typing. */
export const SearchOne: Story = {
  render: () => (
    <Combobox items={PORTS}>
      <ComboboxInput aria-label="Port" placeholder="Choose…" className="w-64" />
      <ComboboxContent><ComboboxEmpty>Nothing found.</ComboboxEmpty><ComboboxList>{(p: (typeof PORTS)[number]) => <ComboboxItem key={p.value} value={p}>{p.label}</ComboboxItem>}</ComboboxList></ComboboxContent>
    </Combobox>
  ),
};
function OneDay() {
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 11, 23));
  return <Calendar mode="single" defaultMonth={day} selected={day} onSelect={setDay} />;
}
export const Day: Story = { render: () => <OneDay /> };
