import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { InboxIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/common/ui/alert';
import { Avatar, AvatarFallback } from '@/common/ui/avatar';
import { Badge } from '@/common/ui/badge';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/common/ui/breadcrumb';
import { Button } from '@/common/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/common/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/common/ui/collapsible';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/common/ui/empty';
import { Progress, ProgressLabel } from '@/common/ui/progress';
import { Separator } from '@/common/ui/separator';
import { Skeleton } from '@/common/ui/skeleton';
import { Spinner } from '@/common/ui/spinner';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/common/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/common/ui/tabs';

const meta = { title: 'Basic/Display', component: Card, decorators: [(Story) => <div className="max-w-xl"><Story /></div>] } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InACard: Story = {
  render: () => (
    <Card><CardHeader><CardTitle>Shipment</CardTitle><CardDescription>From Hamburg to Singapore</CardDescription></CardHeader>
      <CardContent>Two containers, 24 tonnes.</CardContent><CardFooter><Button variant="outline">Open</Button></CardFooter></Card>
  ),
};
export const InATable: Story = {
  render: () => (
    <Table>
      <TableHeader><TableRow><TableHead>Charge</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
      <TableBody>
        <TableRow><TableCell>Ocean freight</TableCell><TableCell className="text-right">1,200.00</TableCell></TableRow>
        <TableRow><TableCell>Documents</TableCell><TableCell className="text-right">30.00</TableCell></TableRow>
      </TableBody>
      <TableFooter><TableRow><TableCell>Total</TableCell><TableCell className="text-right">1,230.00</TableCell></TableRow></TableFooter>
    </Table>
  ),
};
export const InTabs: Story = {
  render: () => (
    <div className="grid gap-6">{(['default', 'line'] as const).map((variant) => (
      <Tabs key={variant} defaultValue="one"><TabsList variant={variant}><TabsTrigger value="one">General</TabsTrigger><TabsTrigger value="two">Contact</TabsTrigger></TabsList>
        <TabsContent value="one">General facts</TabsContent><TabsContent value="two">Contact facts</TabsContent></Tabs>
    ))}</div>
  ),
};
export const Unfolding: Story = {
  render: () => <Collapsible><CollapsibleTrigger render={<Button variant="outline" />}>More</CollapsibleTrigger><CollapsibleContent className="
    pt-2
  ">Shown on request.</CollapsibleContent></Collapsible>,
};
export const Badges: Story = {
  render: () => <div className="flex gap-2">{(['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const).map((v) => <Badge key={v} variant={v}>{v}</Badge>)}</div>,
};
export const Avatars: Story = {
  render: () => <div className="flex items-center gap-3">{(['sm', 'default', 'lg'] as const).map((s) => <Avatar key={s} size={s}><AvatarFallback>AB</AvatarFallback></Avatar>)}</div>,
};
export const PlainAlert: Story = { render: () => <Alert><AlertTitle>Nightly work</AlertTitle><AlertDescription>The system is closed from 1 to 2.</AlertDescription></Alert> };
export const NothingYet: Story = {
  render: () => (
    <Empty><EmptyHeader><EmptyMedia variant="icon"><InboxIcon aria-hidden /></EmptyMedia><EmptyTitle>No partners yet</EmptyTitle><EmptyDescription>Add the first one.</EmptyDescription></EmptyHeader>
      <EmptyContent><Button>New</Button></EmptyContent></Empty>
  ),
};
export const Waiting: Story = { render: () => <div className="grid gap-4"><Spinner /><Skeleton className="h-8" /><Skeleton className="
  h-8 w-1/2
" /></div> };
export const Line: Story = { render: () => <div className="grid gap-3">Above<Separator />Below</div> };
/** New: no screen uses it yet. Meant for a limit such as the users of a package. */
export const UsedOfLimit: Story = { render: () => <Progress value={12} max={50}><ProgressLabel>Users</ProgressLabel><span className="
  ml-auto text-muted-foreground
">12 of 50</span></Progress> };
/** New: no screen uses it yet. Meant for system administration, which has no tabs. */
export const Path: Story = {
  render: () => (
    <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="#tenants">Tenants</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbPage>NORTH</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
  ),
};
