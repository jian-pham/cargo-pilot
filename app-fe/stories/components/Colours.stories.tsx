import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card } from '@/common/ui/card';

/** Read from `app/globals.css`, the only place where a colour is set. */
const names = () => [...document.styleSheets].flatMap((sheet) => {
  try { return [...sheet.cssRules]; } catch { return []; }
}).flatMap((rule) => [...rule.cssText.matchAll(/--(color-[a-z-]+):/g)].map((match) => match[1]!));

function Colours() {
  return (
    <div className="grid grid-cols-4 gap-3">
      {[...new Set(names())].map((name) => (
        <Card key={name} className="gap-0 py-0">
          <div className="h-14 border-b border-border" style={{ background: `var(--${name})` }} />
          <code className="p-2 text-xs">{name.replace('color-', '')}</code>
        </Card>
      ))}
    </div>
  );
}

const SIZES = ['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl'];

const meta = { title: 'Foundations/Look', component: Colours } satisfies Meta<typeof Colours>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AllColours: Story = {};
export const Text: Story = { render: () => <div className="grid gap-3">{SIZES.map((size) => <p key={size} className={size}>{size}: Shipment 2026-0042, 1,250.00 USD</p>)}</div> };
export const Weights: Story = { render: () => <div className="grid gap-3"><p className="font-normal">Normal</p><p className="font-medium">Medium</p><p className="
  font-semibold
">Semibold</p></div> };
export const Corners: Story = {
  render: () => <div className="flex gap-4">{['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl'].map((corner) => <div key={corner} className={`
    flex size-24 items-center justify-center border border-input text-xs
    ${corner}
  `}>{corner}</div>)}</div>,
};
