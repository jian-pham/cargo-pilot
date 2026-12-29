import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { TabPanel } from '@/common/tabs/TabPanel';
import { Button } from '@/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/common/ui/dialog';
import { Input } from '@/common/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/common/ui/sheet';

const TABS = ['Partners', 'Locations'];

function Screen({ name }: { name: string }) {
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(0);
  return (
    <div className="grid justify-items-start gap-4">
      <Input aria-label={`Search ${name}`} placeholder={`Search ${name}`} />
      <div className="flex gap-2">
        <Button variant="destructive" onClick={() => setAsking(true)}>Delete</Button>
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Rename</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Rename in {name}</DialogTitle><DialogDescription>It covers this tab only.</DialogDescription></DialogHeader>
            <Input aria-label="New name" />
          </DialogContent>
        </Dialog>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>Filter</SheetTrigger>
          <SheetContent><SheetHeader><SheetTitle>Filter {name}</SheetTitle><SheetDescription>It covers this tab only.</SheetDescription></SheetHeader></SheetContent>
        </Sheet>
      </div>
      <p>Deleted in {name}: {deleted}</p>
      <ConfirmDialog open={asking} title={`Delete from ${name}?`} text="This cannot be undone." action="Delete it" onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); setDeleted(deleted + 1); }} />
    </div>
  );
}

/** The panels are those of the application. Only the strip is simpler, because a story has no address. */
function TwoTabs() {
  const [active, setActive] = useState(TABS[0]);
  return (
    <div className="flex h-96 flex-col border border-border">
      <div role="tablist" className="flex gap-1 border-b border-border bg-sunken p-1">
        {TABS.map((name) => (
          <Button key={name} role="tab" size="sm" variant={name === active ? 'outline' : 'ghost'} aria-selected={name === active} onClick={() => setActive(name)}>{name}</Button>
        ))}
      </div>
      {TABS.map((name) => (
        <TabPanel key={name} place={{ key: name, path: name, search: '', active: name === active, screen: null }}><Screen name={name} /></TabPanel>
      ))}
    </div>
  );
}

const meta = { title: 'Popups/In tabs', component: TwoTabs } satisfies Meta<typeof TwoTabs>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Open a question, a dialog or a sheet, go to the other tab and work there. Coming back, it is as it was left. */
export const TryIt: Story = {};

/** Each tab has a question of its own. Answering one leaves the other open. */
export const AQuestionInEachTab: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tab = (name: string) => canvas.getByText(name, { selector: '[role=tab]' });
    const question = (name: string) => canvas.queryByText(`Delete from ${name}?`);
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(question('Partners')).toBeVisible());
    await userEvent.click(tab('Locations'));
    await waitFor(() => expect(question('Partners')).not.toBeVisible());
    await userEvent.type(canvas.getByPlaceholderText('Search Locations'), 'Hamburg');
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(question('Locations')).toBeVisible());
    await userEvent.click(within(question('Locations')!.closest<HTMLElement>('[role=alertdialog]')!).getByTestId('action-confirm'));
    await waitFor(() => expect(question('Locations')).toBeNull());
    await expect(canvas.getByText('Deleted in Locations: 1')).toBeVisible();
    await userEvent.click(tab('Partners'));
    await waitFor(() => expect(question('Partners')).toBeVisible());
    await expect(canvas.getByText('Deleted in Partners: 0')).toBeInTheDocument();
  },
};

/** What is typed in a dialog survives a visit to another tab. */
export const ADialogIsKept: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tab = (name: string) => canvas.getByText(name, { selector: '[role=tab]' });
    await userEvent.click(canvas.getByRole('button', { name: 'Rename' }));
    await userEvent.type(await canvas.findByLabelText('New name'), 'Blue Wave');
    await userEvent.click(tab('Locations'));
    await waitFor(() => expect(canvas.getByLabelText('New name')).not.toBeVisible());
    await userEvent.click(tab('Partners'));
    await waitFor(() => expect(canvas.getByLabelText('New name')).toBeVisible());
    await expect(canvas.getByLabelText('New name')).toHaveValue('Blue Wave');
  },
};
