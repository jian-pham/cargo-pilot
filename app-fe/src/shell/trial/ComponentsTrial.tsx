'use client';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Notice } from '@/common/components/feedback/Notice';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { useAppForm } from '@/common/form';
import { required, requiredDate } from '@/common/form/validators';
import { Button } from '@/common/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/common/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/common/ui/dialog';
import { Input } from '@/common/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/common/ui/sheet';
import { toast } from '@/common/ui/sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/common/ui/tooltip';

const PORTS = [
  { value: 'VNSGN', label: 'VNSGN – Hồ Chí Minh' }, { value: 'VNHPH', label: 'VNHPH – Hải Phòng' }, { value: 'SGSIN', label: 'SGSIN – Singapore' },
  { value: 'NLRTM', label: 'NLRTM – Rotterdam' }, { value: 'USLAX', label: 'USLAX – Los Angeles' },
];
const MODES = [{ value: 'SEA', label: 'Sea' }, { value: 'AIR', label: 'Air' }, { value: 'ROAD', label: 'Road' }];
const TERMS = [{ value: 'PREPAID', label: 'Prepaid' }, { value: 'COLLECT', label: 'Collect' }];

export const ComponentsTrial = ({ id }: { id: string }) => (
  <div className="grid max-w-3xl gap-4">
    <h1 className="text-xl font-semibold">Components {id}</h1>
    <FormCard />
    <PopupsCard />
    <MessagesCard />
  </div>
);

function FormCard() {
  const [saved, setSaved] = useState<string | null>(null);
  const form = useAppForm({
    defaultValues: { reference: '', note: '', mode: '', port: '', departure: '', terms: '', insured: false, notify: false },
    onSubmit: ({ value, formApi }) => {
      setSaved(JSON.stringify(value));
      formApi.reset(value);
    },
  });
  return (
    <Card>
      <CardHeader><CardTitle>Form</CardTitle></CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Frame className="grid grid-cols-2 gap-4">
            <form.AppField name="reference" validators={{ onSubmit: required }}>{(field) => <field.TextInput label="Reference" />}</form.AppField>
            <form.AppField name="departure" validators={{ onSubmit: requiredDate }}>{(field) => <field.DateInput label="Departure" />}</form.AppField>
            <form.AppField name="mode" validators={{ onSubmit: required }}>{(field) => <field.SelectInput label="Mode" options={MODES} />}</form.AppField>
            <form.AppField name="port" validators={{ onSubmit: required }}>{(field) => <field.ComboInput label="Port" options={PORTS} />}</form.AppField>
            <form.AppField name="terms" validators={{ onSubmit: required }}>{(field) => <field.RadioInput label="Terms" options={TERMS} />}</form.AppField>
            <form.AppField name="note">{(field) => <field.TextAreaInput label="Note" />}</form.AppField>
            <form.AppField name="insured">{(field) => <field.CheckInput label="Insured" />}</form.AppField>
            <form.AppField name="notify">{(field) => <field.SwitchInput label="Notify" />}</form.AppField>
            <form.SubmitButton className="justify-self-start">Save</form.SubmitButton>
          </form.Frame>
        </form.AppForm>
        {saved && <output data-testid="saved" className="mt-4 block text-xs">{saved}</output>}
      </CardContent>
    </Card>
  );
}

function PopupsCard() {
  const [asking, setAsking] = useState(false);
  return (
    <Card>
      <CardHeader><CardTitle>Popups</CardTitle></CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>A dialog</DialogTitle><DialogDescription>It covers this tab only.</DialogDescription></DialogHeader>
            <Input aria-label="In the dialog" />
          </DialogContent>
        </Dialog>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>Sheet</SheetTrigger>
          <SheetContent><SheetHeader><SheetTitle>A sheet</SheetTitle><SheetDescription>From the side.</SheetDescription></SheetHeader></SheetContent>
        </Sheet>
        <Button variant="outline" onClick={() => setAsking(true)}>Confirm</Button>
        <ConfirmDialog open={asking} title="Delete it?" text="This cannot be undone." action="Delete" onCancel={() => setAsking(false)}
          onConfirm={() => { setAsking(false); toast.success('Deleted.'); }} />
        <Button variant="outline" onClick={() => toast.error('Something failed.')}>Toast</Button>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>Tooltip</TooltipTrigger>
          <TooltipContent>A short hint</TooltipContent>
        </Tooltip>
      </CardContent>
    </Card>
  );
}

const MessagesCard = () => (
  <Card>
    <CardHeader><CardTitle>Messages and tabs</CardTitle></CardHeader>
    <CardContent className="grid gap-4">
      <Notice tone="error">Error</Notice><Notice tone="success">Success</Notice><Notice tone="info">Info</Notice>
      <div className="flex gap-2">{(['neutral', 'success', 'warning', 'destructive', 'info'] as const).map((tone) => <StatusLabel key={tone} tone={tone}>{tone}</StatusLabel>)}</div>
      <Tabs defaultValue="one"><TabsList><TabsTrigger value="one">One</TabsTrigger><TabsTrigger value="two">Two</TabsTrigger></TabsList>
        <TabsContent value="one">First</TabsContent><TabsContent value="two">Second</TabsContent></Tabs>
    </CardContent>
  </Card>
);
