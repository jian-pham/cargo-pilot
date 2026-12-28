'use client';
import { cn } from 'cn';
import { MENU_ICONS } from '@/common/menu/icons';
import { AppLink } from '@/common/navigation/links';
import type { Program } from '@/modules/platform/types';
import { hasPage } from '../routes';
import type { MenuArea } from './menu-tree';

const SELECTED = 'bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground';

/** Groups and screens have an icon only when an administrator chose one. */
function Chosen({ icon }: { icon?: string | null }) {
  const Icon = icon ? MENU_ICONS[icon] : undefined;
  return Icon ? <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : null;
}

type Props = {
  area: MenuArea;
  /** Whether its name stands above it. */
  named: boolean;
  current?: Program;
  /** Where a screen opens, by its code. */
  target: (code: string) => string;
  onDone: () => void;
};

/** One area of the panel, with a column for each of its groups. */
export function MenuSection({ area, named, current, target, onDone }: Props) {
  return (
    <section aria-label={area.name} className="border-b border-border last:border-b-0">
      {named && <h2 className="px-4 pt-3 font-semibold">{area.name}</h2>}
      <div className="flex flex-wrap">
        {area.groups.map((group) => (
          <div key={group.code} className="w-64 p-2">
            <h3 className="mx-2 my-1.5 flex items-center gap-2 border-l-3 border-primary pl-2 font-medium"><Chosen icon={group.icon} />{group.name}</h3>
            {group.programs.map((p) => (
              <AppLink key={p.code} href={target(p.code)} onClick={onDone} data-testid={`menu-${p.code}`} aria-current={p === current ? 'page' : undefined}
                className={cn(`
                  flex items-center gap-2 rounded-md px-2 py-1.5
                  focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring
                `, p === current ? SELECTED : 'hover:bg-muted', p !== current && !hasPage(p) && 'text-muted-foreground')}><Chosen icon={p.icon} />{p.name}</AppLink>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
