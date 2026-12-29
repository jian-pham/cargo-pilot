import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { ConfirmDialog } from '@/common/components/feedback/ConfirmDialog';
import { Button } from '@/common/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/common/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';
import { Input } from '@/common/ui/input';
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/common/ui/popover';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/common/ui/sheet';
import { toast, Toaster } from '@/common/ui/sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/common/ui/tooltip';

const meta = { title: 'Popups/All', component: Dialog } satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InADialog: Story = {
  render: () => (
    <Dialog><DialogTrigger render={<Button variant="outline" />}>Open the dialog</DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>Rename</DialogTitle><DialogDescription>Others see the new name at once.</DialogDescription></DialogHeader>
        <Input aria-label="Name" defaultValue="Blue Wave" /><DialogFooter><Button>Save</Button></DialogFooter></DialogContent></Dialog>
  ),
};
function Asking() {
  const [open, setOpen] = useState(false);
  return (
    <><Button variant="destructive" onClick={() => setOpen(true)}>Delete</Button>
      <ConfirmDialog open={open} title="Delete this partner?" text="This cannot be undone." action="Delete" onCancel={() => setOpen(false)} onConfirm={() => setOpen(false)} /></>
  );
}
/** `ConfirmDialog`: before something that cannot be undone. The button names what happens, never "OK". */
export const Confirm: Story = { render: () => <Asking /> };
export const FromTheSide: Story = {
  render: () => (
    <Sheet><SheetTrigger render={<Button variant="outline" />}>Open the sheet</SheetTrigger>
      <SheetContent><SheetHeader><SheetTitle>Filter</SheetTitle><SheetDescription>From the side.</SheetDescription></SheetHeader></SheetContent></Sheet>
  ),
};
export const Menu: Story = {
  render: () => (
    <DropdownMenu><DropdownMenuTrigger render={<Button variant="outline" />}>Actions</DropdownMenuTrigger>
      <DropdownMenuContent><DropdownMenuItem>Copy</DropdownMenuItem><DropdownMenuItem>Print</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem variant="destructive">Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
  ),
};
export const InAPopover: Story = {
  render: () => (
    <Popover><PopoverTrigger render={<Button variant="outline" />}>Details</PopoverTrigger>
      <PopoverContent><PopoverHeader><PopoverTitle>Hamburg</PopoverTitle><PopoverDescription>Free time ends in two days.</PopoverDescription></PopoverHeader></PopoverContent></Popover>
  ),
};
export const Hint: Story = {
  render: () => <Tooltip><TooltipTrigger render={<Button variant="outline" />}>Point at me</TooltipTrigger><TooltipContent>A short hint</TooltipContent></Tooltip>,
};
export const Toasts: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline" onClick={() => toast.success('Saved.')}>Success</Button><Button variant="outline" onClick={() => toast.error('Not saved.')}>Error</Button><Toaster />
    </div>
  ),
};
