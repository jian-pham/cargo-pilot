import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/common/ui/button';

const meta = {
  title: 'Basic/Button', component: Button, args: { children: 'Save' },
  argTypes: {
    variant: { control: 'select', options: ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] },
    size: { control: 'select', options: ['default', 'xs', 'sm', 'lg'] },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Variants: Story = {
  render: () => <div className="flex flex-wrap gap-2">{(['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const).map((v) => <Button key={v} variant={v}>{v}</Button>)}</div>,
};
export const Sizes: Story = {
  render: () => <div className="flex items-center gap-2">{(['xs', 'sm', 'default', 'lg'] as const).map((s) => <Button key={s} size={s}>{s}</Button>)}</div>,
};
export const WithIcon: Story = { render: () => <Button><PlusIcon aria-hidden />New</Button> };
/** An icon alone needs an `aria-label`. */
export const IconOnly: Story = { render: () => <Button variant="outline" size="icon" aria-label="Delete"><Trash2Icon aria-hidden /></Button> };
export const Disabled: Story = { args: { disabled: true } };
