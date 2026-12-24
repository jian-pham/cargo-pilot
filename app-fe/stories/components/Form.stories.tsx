import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { action } from 'storybook/actions';
import { expect, userEvent } from 'storybook/test';
import { useAppForm } from '@/common/form';
import { SearchForm } from '@/common/form/SearchForm';
import { required, requiredDate } from '@/common/form/validators';
import { Button } from '@/common/ui/button';

const PORTS = [{ value: 'DEHAM', label: 'DEHAM – Hamburg' }, { value: 'SGSIN', label: 'SGSIN – Singapore' }, { value: 'USLAX', label: 'USLAX – Los Angeles' }];
const GROUPS = [
  { value: 'MDM', label: 'Master data', options: [{ value: 'MDM_CMP', label: 'Companies' }, { value: 'MDM_LOC', label: 'Places' }] },
  { value: 'ADM', label: 'Administration', options: [{ value: 'ADM_ORG', label: 'Organisation' }] },
];
const MODES = [{ value: 'SEA', label: 'Sea' }, { value: 'AIR', label: 'Air' }];
const TERMS = [{ value: 'PREPAID', label: 'Prepaid' }, { value: 'COLLECT', label: 'Collect' }];

/** Every field of `useAppForm`. A form of the application is made of these only. */
function AllFields({ filled }: { filled: boolean }) {
  const form = useAppForm({
    defaultValues: filled
      ? { reference: 'SGN-0042', note: 'Handle with care', mode: 'SEA', port: 'SGSIN', group: 'MDM_LOC', departure: '2026-12-23', terms: 'PREPAID', insured: true, notify: true }
      : { reference: '', note: '', mode: '', port: '', group: '', departure: '', terms: '', insured: false, notify: false },
    onSubmit: ({ value }) => action('save')(value),
  });
  return (
    <form.AppForm>
      <form.Frame className="grid max-w-2xl grid-cols-2 gap-4">
        <form.AppField name="reference" validators={{ onSubmit: required }}>{(field) => <field.TextInput label="Reference" />}</form.AppField>
        <form.AppField name="departure" validators={{ onSubmit: requiredDate }}>{(field) => <field.DateInput label="Departure" />}</form.AppField>
        <form.AppField name="mode" validators={{ onSubmit: required }}>{(field) => <field.SelectInput label="Mode" options={MODES} />}</form.AppField>
        <form.AppField name="port" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label="Port" options={PORTS} />}</form.AppField>
        <form.AppField name="group" validators={{ onSubmit: required }}>{(field) => <field.TreeInput label="Group" branches={GROUPS} />}</form.AppField>
        <form.AppField name="terms" validators={{ onSubmit: required }}>{(field) => <field.RadioInput label="Terms" options={TERMS} />}</form.AppField>
        <form.AppField name="note">{(field) => <field.TextAreaInput label="Note" />}</form.AppField>
        <form.AppField name="insured">{(field) => <field.CheckInput label="Insured" />}</form.AppField>
        <form.AppField name="notify">{(field) => <field.SwitchInput label="Notify" />}</form.AppField>
        <form.SubmitButton className="justify-self-start">Save</form.SubmitButton>
      </form.Frame>
    </form.AppForm>
  );
}

const meta = { title: 'Form/Fields', component: AllFields, args: { filled: false } } satisfies Meta<typeof AllFields>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { filled: true } };
export const Refused: Story = {
  play: async ({ canvas }) => {
    await canvas.findByTestId('field-port');
    await userEvent.click(canvas.getByTestId('action-submit'));
    await expect((await canvas.findAllByRole('alert')).length).toBe(6);
  },
};
export const Search: Story = { render: () => <SearchForm q="blue" onSearch={action('search')}><Button>New</Button></SearchForm> };
