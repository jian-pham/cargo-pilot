'use client';
import { ChevronDownIcon, SquareIcon } from 'lucide-react';
import { PanelButtons } from '@/common/components/record/PanelButtons';
import type { RowAction } from '@/common/grid/rowActions';
import { tabName } from '@/common/navigation/address';
import { useNavigate } from '@/common/navigation/links';
import { Button } from '@/common/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/common/ui/dropdown-menu';
import { type Drawn, drawn, grouped } from './drawn';
import { BUTTON_ICONS } from './icons';
import type { Functions, ScreenButton } from './types';

const VARIANTS = { MAIN: 'default', NORMAL: 'outline', DANGER: 'destructive' } as const;
const NONE: Functions = {};

/**
 * The buttons that were set for this screen (02-design/buttons.md), above its list or in the side panel. New, Edit and Save are not among them: a page
 * draws those itself. `functions` is what the page does for the functions that it declares.
 */
export function PageButtons({ buttons, place, record, functions = NONE }: { buttons: ScreenButton[]; place: 'LIST' | 'PANEL'; record?: object; functions?: Functions }) {
  const nav = useNavigate();
  const groups = grouped(drawn(buttons, place, functions, (code) => nav.push(tabName(code)), record));
  if (groups.length === 0) return null;
  const all = groups.map((some) => <Group key={some[0]!.button.id} some={some} />);
  return place === 'PANEL' ? <PanelButtons>{all}</PanelButtons> : all;
}

function Group({ some }: { some: Drawn[] }) {
  const { group } = some[0]!.button;
  if (!group) return <One one={some[0]!} />;
  if (!group.menu) return <div role="group" aria-label={group.name} className="flex gap-1">{some.map((one) => <One key={one.button.id} one={one} />)}</div>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" data-testid={`group-${group.id}`} />}>{group.name}<ChevronDownIcon aria-hidden /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {some.map(({ button, run, disabled, reason }) => (
          <DropdownMenuItem key={button.id} data-testid={`action-${button.id}`} disabled={disabled} onClick={run}>
            <Icon name={button.icon} />{button.name}{reason && <span className="text-xs">{reason}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function One({ one: { button, run, disabled, reason } }: { one: Drawn }) {
  // The title is outside: the mouse does not reach a button that is off.
  return (
    <span title={reason} className="inline-flex">
      <Button variant={VARIANTS[button.style]} data-testid={`action-${button.id}`} disabled={disabled} aria-description={reason} onClick={run}><Icon name={button.icon} />{button.name}</Button>
    </span>
  );
}

function Icon({ name }: { name: string }) {
  const Found = BUTTON_ICONS[name];
  return Found ? <Found aria-hidden /> : null;
}

/** Those of the menu of a row, for `more` of `useRecordActions`. That menu has no groups of its own: the buttons of one stand one after the other. */
export function useRowButtons(buttons: ScreenButton[]) {
  const nav = useNavigate();
  return (record: object, functions: Functions = NONE): RowAction[] => grouped(drawn(buttons, 'ROW', functions, (code) => nav.push(tabName(code)), record)).flat()
    .map(({ button, run, disabled, reason }) => ({ key: button.id, label: reason ? `${button.name} (${reason})` : button.name, icon: BUTTON_ICONS[button.icon] ?? SquareIcon, run, disabled }));
}
