import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { action } from 'storybook/actions';
import { Ship } from '@/common/art/Ship';
import { BrandMark, Logo } from '@/common/art/SignInArt';
import { CopyField } from '@/common/components/CopyField';
import { DetailList } from '@/common/components/record/DetailList';
import { Loading } from '@/common/components/feedback/Loading';
import { LocaleSwitch } from '@/common/components/preferences/LocaleSwitch';
import { Notice } from '@/common/components/feedback/Notice';
import { Pager } from '@/common/components/record/Pager';
import { StatusLabel } from '@/common/components/record/StatusLabel';
import { ThemeSwitch } from '@/common/components/preferences/ThemeSwitch';
import { Button } from '@/common/ui/button';

/** Our own components in `src/common/components`, made of the basic ones. */
const meta = { title: 'Shared/All', component: Notice, args: { tone: 'info', children: 'You can view this record but not change it.' }, decorators: [(Story) => <div className="
  max-w-xl
"><Story /></div>] } satisfies Meta<typeof Notice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Message: Story = {};
export const MessageTones: Story = {
  render: () => (
    <div className="grid gap-3"><Notice tone="error" action={<Button variant="outline" size="xs">Try again</Button>}>No answer from the server.</Notice>
      <Notice tone="warning" status={409}>Someone else changed this record.</Notice>
      <Notice tone="success">Saved.</Notice><Notice tone="info">Read only.</Notice></div>
  ),
};
export const Status: Story = {
  render: () => <div className="flex gap-2">{(['neutral', 'success', 'warning', 'destructive', 'info'] as const).map((tone) => <StatusLabel key={tone} tone={tone}>{tone}</StatusLabel>)}</div>,
};
export const Pages: Story = { render: () => <Pager sizes meta={{ page: 1, size: 50, total: 130 }} onPage={action('page')} /> };
export const ManyPages: Story = { render: () => <div className="grid gap-3">{[0, 4, 19].map((page) => <Pager key={page} sizes meta={{ page, size: 50, total: 1000 }} onPage={action('page')} />)}</div> };
export const WhileLoading: Story = { render: () => <Loading /> };
export const Switches: Story = { render: () => <div className="flex gap-2"><LocaleSwitch /><ThemeSwitch initial="system" /></div> };
export const Art: Story = { render: () => <div className="flex items-center gap-8"><Logo name="Cargo Pilot" /><BrandMark /><Ship /></div> };
/** New: no screen uses it yet. Meant for a link that is shown once. */
export const CopyOnce: Story = { render: () => <CopyField label="Link for the first administrator" value="https://example.com/password#k7Qm2" note="Works for 24 hours, and only once." /> };
/** New: no screen uses it yet. Meant for a record that is read, not edited. */
export const Details: Story = {
  render: () => <DetailList items={[{ label: 'Code', value: 'NORTH' }, { label: 'Customer', value: 'North Sea Lines' }, { label: 'State', value: <StatusLabel tone="success">Active</StatusLabel> }, { label: 'End date', value: null }]} />,
};
