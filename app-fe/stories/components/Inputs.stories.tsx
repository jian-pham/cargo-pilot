import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SearchIcon } from 'lucide-react';
import { Checkbox } from '@/common/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/common/ui/field';
import { Input } from '@/common/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/common/ui/input-group';
import { Label } from '@/common/ui/label';
import { NativeSelect, NativeSelectOption } from '@/common/ui/native-select';
import { RadioGroup, RadioGroupItem } from '@/common/ui/radio-group';
import { Switch } from '@/common/ui/switch';
import { Textarea } from '@/common/ui/textarea';

/** The bare controls. A form uses the fields under Form, which add the label and the error. */
const meta = { title: 'Basic/Inputs', component: Input, decorators: [(Story) => <div className="w-80"><Story /></div>] } satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { args: { 'aria-label': 'Reference', placeholder: 'Reference' } };
export const Disabled: Story = { args: { 'aria-label': 'Reference', value: 'SGN-0042', disabled: true, readOnly: true } };
export const WithLabelAndError: Story = {
  render: () => (
    <Field data-invalid><FieldLabel htmlFor="code">Code</FieldLabel><Input id="code" aria-invalid defaultValue="BLUE WAVE" />
      <FieldDescription>Capitals and digits.</FieldDescription><FieldError>No spaces, please.</FieldError></Field>
  ),
};
export const Multiline: Story = { render: () => <Textarea aria-label="Note" placeholder="Note" /> };
export const Group: Story = {
  render: () => (
    <div className="grid gap-3">
      <InputGroup><InputGroupAddon><SearchIcon aria-hidden /></InputGroupAddon><InputGroupInput aria-label="Search" placeholder="Search" /></InputGroup>
      <InputGroup><InputGroupInput aria-label="Weight" defaultValue="1250" /><InputGroupAddon align="inline-end"><InputGroupText>kg</InputGroupText></InputGroupAddon></InputGroup>
    </div>
  ),
};
export const Checkboxes: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex items-center gap-2"><Checkbox id="a" defaultChecked /><Label htmlFor="a">Insured</Label></div>
      <div className="flex items-center gap-2"><Checkbox id="b" /><Label htmlFor="b">Dangerous goods</Label></div>
      <div className="flex items-center gap-2"><Checkbox id="c" disabled /><Label htmlFor="c">Not available</Label></div>
    </div>
  ),
};
export const Radio: Story = {
  render: () => (
    <RadioGroup defaultValue="prepaid" aria-label="Terms">
      <div className="flex items-center gap-2"><RadioGroupItem id="p" value="prepaid" /><Label htmlFor="p">Prepaid</Label></div>
      <div className="flex items-center gap-2"><RadioGroupItem id="q" value="collect" /><Label htmlFor="q">Collect</Label></div>
    </RadioGroup>
  ),
};
export const Switches: Story = {
  render: () => <div className="flex items-center gap-4"><Switch aria-label="On" defaultChecked /><Switch aria-label="Off" /><Switch aria-label="Small" size="sm" defaultChecked /></div>,
};
export const BrowserSelect: Story = {
  render: () => <NativeSelect aria-label="Mode"><NativeSelectOption value="SEA">Sea</NativeSelectOption><NativeSelectOption value="AIR">Air</NativeSelectOption></NativeSelect>,
};
